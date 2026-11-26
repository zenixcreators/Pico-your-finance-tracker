import AsyncStorage from "@react-native-async-storage/async-storage";
import { ITransactionRepository, Transaction } from "@/state/transactionRepository";
import { parseNotification, parseRefund } from "@/utils/notificationParser";
import { computeRawHash, checkDuplicateStatus } from "@/utils/deduplication";
import { normalizeNotificationPayload } from "@/utils/notificationPayload";
import { isPackageAllowed, isOwnAppPackage } from "@/utils/sourceGating";
import { routeTransaction } from "@/utils/reviewRouting";
import { applyRefundToMatchingTransaction } from "@/utils/refunds";
import { MerchantMemoryMap, resolveCategoryForMerchant } from "@/state/merchantMemory";

export type ProcessNotificationDeps = {
  repository: ITransactionRepository;
  clock: {
    now: () => number;
    isoNow: () => string;
  };
  merchantMemory: {
    getMap: () => Promise<MerchantMemoryMap>;
  };
  notifier: {
    postPendingNotification: (tx: Transaction) => void | Promise<void>;
    cancelNotification: (txId: string) => void | Promise<void>;
  };
  logger: {
    log: (msg: string) => void;
  };
  events: {
    emitTransactionAdded: (tx: Transaction) => void;
  };
  ownPackageName: string;
  isDebug: boolean;
};

export type Category = {
  id: string;
  name: string;
  emoji?: string;
  color?: string;
  monthlyBudget?: number;
};

export async function loadCategoriesFromStorage(logger?: { log: (msg: string) => void }): Promise<Category[] | null> {
  try {
    const raw = await AsyncStorage.getItem("pico:v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.categories) && parsed.categories.length > 0) {
      return parsed.categories as Category[];
    }
    return null;
  } catch (e) {
    logger?.log(`Failed to load categories from storage: ${String(e)}`);
    return null;
  }
}

export async function processNotification(
  deps: ProcessNotificationDeps,
  rawEvent: any
): Promise<Transaction | null> {
  const notification = normalizeNotificationPayload(rawEvent);
  if (!notification) {
    deps.logger.log("Empty notification payload");
    return null;
  }

  const pkg = notification.packageName || notification.app || "";

  // FIRST RULE: Ignore notification from Pico's own package
  if (isOwnAppPackage(pkg, deps.ownPackageName)) {
    deps.logger.log(`Ignored own package notification: ${pkg}`);
    return null;
  }

  // Source Gating
  if (!isPackageAllowed(pkg, deps.isDebug)) {
    deps.logger.log(`${pkg} - Package not monitored`);
    return null;
  }

  // Always ensure repository migration before reading
  await deps.repository.ensureMigrated();

  const appName = notification.app || pkg || "Auto-Detected";
  const nowMs = deps.clock.now();
  const nowIso = deps.clock.isoNow();

  // Process grouped messages as individual candidates if present, else single text
  const candidateTexts: string[] = [];
  if (Array.isArray(notification.groupedMessages) && notification.groupedMessages.length > 0) {
    for (const msg of notification.groupedMessages) {
      const textPart = [msg.title, msg.text].filter(Boolean).join(" ");
      if (textPart) candidateTexts.push(textPart);
    }
  } else {
    const singleText = [
      notification.title,
      notification.titleBig,
      notification.text,
      notification.bigText,
      notification.summaryText,
      notification.subText,
      notification.extraInfoText,
    ]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .join(" ");

    if (singleText) candidateTexts.push(singleText);
  }

  if (candidateTexts.length === 0) {
    deps.logger.log("No readable text found in notification");
    return null;
  }

  let lastSavedTx: Transaction | null = null;

  for (const searchText of candidateTexts) {
    const deliveryKey = `${pkg}:${notification.key || ""}:${notification.postTime || nowMs}:${computeRawHash(searchText)}`;
    let isNewCreated = false;

    const resultTx = await deps.repository.ingest(deliveryKey, async (existingFromIngest) => {
      isNewCreated = true;
      const existingTxs = existingFromIngest || (await deps.repository.getAll());

      // 1. Check for Refund / Reversal
      const refund = parseRefund(searchText, appName);
      if (refund) {
        const refundResult = applyRefundToMatchingTransaction(existingTxs, refund);
        if (refundResult?.ambiguous) {
          deps.logger.log(`Ambiguous refund for ₹${refund.amount} matches multiple candidates`);
          const ambiguousTx: Transaction = {
            id: `tx-${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
            amount: refund.amount,
            merchant: refund.merchant,
            reason: "Ambiguous refund match",
            categoryId: "uncategorized",
            paymentApp: appName,
            timestamp: nowIso,
            status: "pending",
            reasons: ["AMBIGUOUS_REFUND_MATCH"],
            deliveryKey,
            sourcePackage: pkg,
            confidence: 0.5,
            rawHash: computeRawHash(searchText),
            parsedSource: appName,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          return ambiguousTx;
        }

        if (refundResult?.updatedTx) {
          if (refundResult.alreadyApplied) {
            deps.logger.log(`Refund already applied: ₹${refund.amount}`);
            return refundResult.updatedTx;
          }
          deps.logger.log(`Applied refund: ₹${refund.amount} to ${refundResult.updatedTx.merchant}`);
          return refundResult.updatedTx;
        }
        deps.logger.log(`Unmatched refund ignored: ₹${refund.amount}`);
        return null;
      }

      // 2. Parse Outgoing Expense
      const memoryMap = await deps.merchantMemory.getMap();
      const memEntry = memoryMap[searchText.toLowerCase().trim()];
      const isKnownMerchantFromText = Boolean(memEntry);

      const parsed = parseNotification(searchText, appName, isKnownMerchantFromText);
      if (!parsed) {
        deps.logger.log("Could not parse payment text");
        return null;
      }

      const rawHash = computeRawHash(searchText);
      const candidate = { ...parsed, rawHash };

      // 3. Deduplication Check
      const dupResult = checkDuplicateStatus(existingTxs, candidate, nowMs, 10 * 60 * 1000);
      if (dupResult.isDuplicate) {
        deps.logger.log(`Skipped duplicate: ₹${parsed.amount} ${parsed.merchant}`);
        return null;
      }

      // 4. Category Lookup from dynamic storage
      let userCategories: Category[] | null = null;
      try {
        userCategories = await loadCategoriesFromStorage(deps.logger);
      } catch (e) {
        deps.logger.log(`Could not load categories from storage, falling back to uncategorized`);
      }

      if (!userCategories) {
        deps.logger.log("Could not load categories from storage, falling back to uncategorized");
      }

      const activeCategories: Category[] = userCategories || [
        { id: "uncategorized", name: "Uncategorized", emoji: "pricetag", color: "#808080", monthlyBudget: 0 }
      ];

      let categoryId = resolveCategoryForMerchant(parsed.merchant, activeCategories, memoryMap);

      // Verify the resolved id exists in the loaded list
      if (!activeCategories.some((c) => c.id === categoryId)) {
        deps.logger.log(`Resolved category ID '${categoryId}' not found in loaded categories list, falling back to uncategorized`);
        const uncategorizedCat = activeCategories.find(
          (c) => c.id === "uncategorized" || c.name.toLowerCase() === "other" || c.name.toLowerCase() === "uncategorized"
        );
        categoryId = uncategorizedCat ? uncategorizedCat.id : "uncategorized";
      }

      const merchantMemEntry = memoryMap[parsed.merchant.toLowerCase().trim()];
      const isTrustedMerchant = Boolean(merchantMemEntry && merchantMemEntry.count >= 2);
      const isKnownMerchant = isTrustedMerchant || Boolean(merchantMemEntry);

      let finalConfidence = parsed.confidence;
      if (parsed.matchedOnlyNewVerb && !isKnownMerchant) {
        finalConfidence = Math.min(finalConfidence, 0.70);
      }

      // 5. Review Routing
      const route = routeTransaction({
        amount: parsed.amount,
        merchant: parsed.merchant,
        categoryId,
        confidence: finalConfidence,
        amountAmbiguous: parsed.amountAmbiguous,
        isPossibleDuplicate: dupResult.isPossibleDuplicate,
        merchantConfidence: parsed.merchantConfidence,
        isTrustedMerchant,
        directionUnknown: parsed.directionUnknown,
      });

      const finalMerchant = dupResult.mergedMerchant || parsed.merchant;

      const newTx: Transaction = {
        id: `tx-${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
        amount: parsed.amount,
        merchant: finalMerchant,
        reason: "Auto-detected (Notification)",
        categoryId: categoryId || "uncategorized",
        paymentApp: parsed.paymentApp || appName,
        timestamp: nowIso,
        status: route.status,
        reasons: route.reasons,
        deliveryKey,
        sourcePackage: pkg,
        confidence: finalConfidence,
        possibleDuplicateOf: dupResult.existingId,
        rawHash,
        parsedSource: appName,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return newTx;
    });

    if (resultTx && isNewCreated) {
      lastSavedTx = resultTx;
      deps.events.emitTransactionAdded(resultTx);

      try {
        await deps.notifier.postPendingNotification(resultTx);
      } catch (e) {
        deps.logger.log(`Failed to post system notification: ${String(e)}`);
      }
    }
  }

  return lastSavedTx;
}
