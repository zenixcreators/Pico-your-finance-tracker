import { normalizeMerchantForComparison, ParsedRefund } from "./notificationParser";
import { Transaction } from "@/state/transactionRepository";

export type RefundApplyResult = {
  updatedTx?: Transaction;
  alreadyApplied?: boolean;
  ambiguous?: boolean;
  candidateCount?: number;
};

export function applyRefundToMatchingTransaction(
  transactions: Transaction[],
  refund: ParsedRefund,
  now = Date.now(),
  windowMs = 30 * 24 * 60 * 60 * 1000
): RefundApplyResult | null {
  const normRefundMerchant = normalizeMerchantForComparison(refund.merchant);

  const matchingCandidates = transactions.filter((t) => {
    if (t.status !== "confirmed" && t.status !== "pending") return false;
    const tTime = new Date(t.timestamp).getTime();
    if (isNaN(tTime) || Math.abs(now - tTime) > windowMs) return false;

    const netAmount = t.amount - (t.refundedAmount || 0);
    if (netAmount < refund.amount) return false;

    const normTxMerchant = normalizeMerchantForComparison(t.merchant);
    const compatible =
      normTxMerchant === normRefundMerchant ||
      normTxMerchant.includes(normRefundMerchant) ||
      normRefundMerchant.includes(normTxMerchant) ||
      normTxMerchant === "bank debit" ||
      normRefundMerchant === "bank debit";

    return compatible;
  });

  if (matchingCandidates.length === 0) return null;

  if (matchingCandidates.length >= 2) {
    return { ambiguous: true, candidateCount: matchingCandidates.length };
  }

  const candidate = matchingCandidates[0];

  const hashKey = refund.rawHash || `${refund.merchant}:${refund.amount}:${refund.timestamp}`;
  const appliedHashes = candidate.appliedRefundHashes || [];

  if (appliedHashes.includes(hashKey)) {
    return { updatedTx: candidate, alreadyApplied: true };
  }

  const updatedTx: Transaction = {
    ...candidate,
    refundedAmount: (candidate.refundedAmount || 0) + refund.amount,
    appliedRefundHashes: [...appliedHashes, hashKey],
    updatedAt: new Date().toISOString(),
  };

  return { updatedTx };
}
