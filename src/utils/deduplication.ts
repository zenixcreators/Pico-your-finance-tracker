import { normalizeMerchantForComparison, ParsedTransaction, TransactionLike } from "./notificationParser";
import * as Crypto from "expo-crypto";

export type DuplicateCheckResult = {
  isDuplicate: boolean;
  isPossibleDuplicate: boolean;
  existingId?: string;
  mergedMerchant?: string;
};

const GENERIC_MERCHANTS = new Set(["bank debit", "upi payment", "payment", "bank", "unknown"]);

export function isGenericMerchant(merchant: string): boolean {
  const norm = normalizeMerchantForComparison(merchant);
  return !norm || GENERIC_MERCHANTS.has(norm);
}

export function computeRawHash(rawText: string): string {
  if (!rawText) return "";
  const norm = rawText.toLowerCase().replace(/\s+/g, "").trim();

  // Simple, fast deterministic string hash for rawHash
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    const char = norm.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}`;
}

export function checkDuplicateStatus(
  existingTransactions: (TransactionLike & { id?: string; rawHash?: string; status?: string })[],
  candidate: ParsedTransaction & { rawHash?: string },
  now = Date.now(),
  duplicateWindowMs = 10 * 60 * 1000
): DuplicateCheckResult {
  const candidateHash = candidate.rawHash;
  const candidateMerchantNorm = normalizeMerchantForComparison(candidate.merchant);
  const candidateIsGeneric = isGenericMerchant(candidate.merchant);

  // 1. Exact rawHash match (check all, including dismissed)
  if (candidateHash) {
    const hashMatch = existingTransactions.find((t) => t.rawHash === candidateHash);
    if (hashMatch) {
      return {
        isDuplicate: true,
        isPossibleDuplicate: false,
        existingId: hashMatch.id,
      };
    }
  }

  // 2. Amount + Time Window match
  for (const existing of existingTransactions) {
    const existingAmount = Number(existing.amount);
    const existingTime = new Date(existing.timestamp || "").getTime();

    if (existingAmount !== candidate.amount || isNaN(existingTime)) continue;
    if (Math.abs(now - existingTime) > duplicateWindowMs) continue;

    const existingMerchantNorm = normalizeMerchantForComparison(existing.merchant);
    const existingIsGeneric = isGenericMerchant(existing.merchant || "");

    // Both generic -> Possible duplicate (do not drop, save as needs_review)
    if (candidateIsGeneric && existingIsGeneric) {
      return {
        isDuplicate: false,
        isPossibleDuplicate: true,
        existingId: existing.id,
      };
    }

    // One generic, one specific -> Duplicate (merge to specific)
    if (candidateIsGeneric && !existingIsGeneric) {
      return {
        isDuplicate: true,
        isPossibleDuplicate: false,
        existingId: existing.id,
        mergedMerchant: existing.merchant,
      };
    }

    if (!candidateIsGeneric && existingIsGeneric) {
      return {
        isDuplicate: true,
        isPossibleDuplicate: false,
        existingId: existing.id,
        mergedMerchant: candidate.merchant,
      };
    }

    // Both specific -> Check compatibility
    const isCompatible =
      existingMerchantNorm === candidateMerchantNorm ||
      existingMerchantNorm.includes(candidateMerchantNorm) ||
      candidateMerchantNorm.includes(existingMerchantNorm);

    if (isCompatible) {
      return {
        isDuplicate: true,
        isPossibleDuplicate: false,
        existingId: existing.id,
        mergedMerchant: existing.merchant,
      };
    }

    // Both specific and DIFFERENT -> NOT a duplicate! (Different shops, same amount)
  }

  return {
    isDuplicate: false,
    isPossibleDuplicate: false,
  };
}
