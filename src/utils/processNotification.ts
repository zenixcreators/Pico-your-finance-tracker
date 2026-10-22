import { ITransactionRepository, Transaction } from "@/state/transactionRepository";
import { parseNotification, parseRefund } from "@/utils/notificationParser";
import { computeRawHash, checkDuplicateStatus } from "@/utils/deduplication";
import { getNotificationSearchText, normalizeNotificationPayload } from "@/utils/notificationPayload";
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
  ownPackageName?: string;
  isDebug?: boolean;
};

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

  // FIRST RULE: Ignore notification from MoneyOS's own package
  if (isOwnAppPackage(pkg, deps.ownPackageName)) {
    deps.logger.log(`Ignored own package notification: ${pkg}`);
    return null;
  }

  // Source Gating
  if (!isPackageAllowed(pkg, deps.isDebug)) {
    deps.logger.log(`Ignored unauthorized package: ${pkg}`);
    return null;
  }

  const searchText = getNotificationSearchText(notification);
  if (!searchText) {
    deps.logger.log("No readable text found in notification");
    return null;
  }

  const appName = notification.app || pkg || "Auto-Detected";
  const nowMs = deps.clock.now();
  const nowIso = deps.clock.isoNow();

  // Compute deterministic deliveryKey
  const deliveryKey = `${pkg}:${notification.key || ""}:${notification.postTime || nowMs}:${computeRawHash(searchText)}`;

  return deps.repository.ingest(deliveryKey, async () => {
    const existingTxs = await deps.repository.getAll();

    // 1. Check for Refund / Reversal
    const refund = parseRefund(searchText, appName);
    if (refund) {
      const updatedTx = applyRefundToMatchingTransaction(existingTxs, refund);
      if (updatedTx) {
        deps.logger.log(`Applied refund: ₹${refund.amount} to ${updatedTx.merchant}`);
        return updatedTx;
      }
      deps.logger.log(`Unmatched refund ignored: ₹${refund.amount}`);
      return null;
    }

    // 2. Parse Outgoing Expense
    const parsed = parseNotification(searchText, appName);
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

    // 4. Category & Memory Lookup
    const memoryMap = await deps.merchantMemory.getMap();
    const categories = [
      { id: "food", name: "Food", emoji: "restaurant", color: "#FF0000", monthlyBudget: 5000 },
      { id: "uncategorized", name: "Uncategorized", emoji: "pricetag", color: "#808080", monthlyBudget: 0 },
    ];
    const categoryId = resolveCategoryForMerchant(parsed.merchant, categories, memoryMap);
    const memEntry = memoryMap[parsed.merchant.toLowerCase().trim()];
    const isTrustedMerchant = Boolean(memEntry && memEntry.count >= 2);

    // 5. Review Routing
    const route = routeTransaction({
      amount: parsed.amount,
      merchant: parsed.merchant,
      categoryId,
      confidence: parsed.confidence,
      amountAmbiguous: parsed.amountAmbiguous,
      isPossibleDuplicate: dupResult.isPossibleDuplicate,
      merchantConfidence: parsed.merchantConfidence,
      isTrustedMerchant,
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
      confidence: parsed.confidence,
      possibleDuplicateOf: dupResult.existingId,
      rawHash,
      parsedSource: appName,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (route.status === "pending") {
      try {
        await deps.notifier.postPendingNotification(newTx);
      } catch (e) {
        deps.logger.log(`Failed to post system notification: ${String(e)}`);
      }
    }

    return newTx;
  });
}
