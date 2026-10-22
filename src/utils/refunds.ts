import { normalizeMerchantForComparison, ParsedRefund } from "./notificationParser";
import { Transaction } from "@/state/transactionRepository";

export function applyRefundToMatchingTransaction(
  transactions: Transaction[],
  refund: ParsedRefund,
  now = Date.now(),
  windowMs = 30 * 24 * 60 * 60 * 1000
): Transaction | null {
  const normRefundMerchant = normalizeMerchantForComparison(refund.merchant);

  const candidate = transactions.find((t) => {
    if (t.status !== "confirmed") return false;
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

  if (!candidate) return null;

  return {
    ...candidate,
    refundedAmount: (candidate.refundedAmount || 0) + refund.amount,
    updatedAt: new Date().toISOString(),
  };
}
