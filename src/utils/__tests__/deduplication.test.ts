import { checkDuplicateStatus } from "../deduplication";
import { ParsedTransaction } from "../notificationParser";
import { Transaction } from "@/state/transactionRepository";

describe("Phase 3A: Deduplication Rules", () => {
  const now = Date.now();

  const existingConfirmed: Transaction = {
    id: "tx-1",
    amount: 500,
    merchant: "Starbucks Coffee",
    reason: "Coffee",
    categoryId: "food",
    paymentApp: "com.phonepe.app",
    timestamp: new Date(now - 2 * 60 * 1000).toISOString(),
    status: "confirmed",
    rawHash: "hash_12345",
    updatedAt: new Date().toISOString(),
  };

  test("exact rawHash match is flagged as duplicate", () => {
    const candidate: ParsedTransaction & { rawHash?: string } = {
      amount: 500,
      merchant: "Starbucks Coffee",
      paymentApp: "com.phonepe.app",
      sourceType: "payment_app",
      merchantConfidence: "high",
      confidence: 0.9,
      rawHash: "hash_12345",
    };

    const res = checkDuplicateStatus([existingConfirmed], candidate, now);
    expect(res.isDuplicate).toBe(true);
    expect(res.existingId).toBe("tx-1");
  });

  test("dismissed-hash blocking: dismissed item with stripped fields blocks candidate with same rawHash", () => {
    const strippedDismissedTx: Transaction = {
      id: "tx-dismissed-1",
      amount: 0,
      merchant: "",
      reason: "",
      categoryId: "uncategorized",
      paymentApp: "",
      timestamp: new Date(now - 5 * 60 * 1000).toISOString(),
      status: "dismissed",
      rawHash: "hash_dismissed_999",
      updatedAt: new Date().toISOString(),
    };

    const candidate: ParsedTransaction & { rawHash?: string } = {
      amount: 750,
      merchant: "Unwanted Merchant",
      paymentApp: "com.phonepe.app",
      sourceType: "payment_app",
      merchantConfidence: "high",
      confidence: 0.8,
      rawHash: "hash_dismissed_999",
    };

    const res = checkDuplicateStatus([strippedDismissedTx], candidate, now);
    expect(res.isDuplicate).toBe(true);
    expect(res.existingId).toBe("tx-dismissed-1");
  });

  test("different shops with same amount in 10-min window are NOT duplicates", () => {
    const candidate: ParsedTransaction & { rawHash?: string } = {
      amount: 500,
      merchant: "Zomato",
      paymentApp: "net.one97.paytm",
      sourceType: "payment_app",
      merchantConfidence: "high",
      confidence: 0.9,
      rawHash: "hash_99999",
    };

    const res = checkDuplicateStatus([existingConfirmed], candidate, now);
    expect(res.isDuplicate).toBe(false);
    expect(res.isPossibleDuplicate).toBe(false);
  });

  test("generic merchant + specific merchant merges to specific merchant", () => {
    const genericCandidate: ParsedTransaction = {
      amount: 500,
      merchant: "Bank Debit",
      paymentApp: "com.sbi.upi",
      sourceType: "bank",
      merchantConfidence: "low",
      confidence: 0.5,
    };

    const res = checkDuplicateStatus([existingConfirmed], genericCandidate, now);
    expect(res.isDuplicate).toBe(true);
    expect(res.mergedMerchant).toBe("Starbucks Coffee");
  });

  test("two same-merchant same-amount debits with different UTRs route as possibleDuplicate instead of being dropped or merged", () => {
    const candidateDifferentUtr: ParsedTransaction & { rawHash?: string } = {
      amount: 500,
      merchant: "Starbucks Coffee",
      paymentApp: "com.phonepe.app",
      sourceType: "payment_app",
      merchantConfidence: "high",
      confidence: 0.9,
      rawHash: "hash_different_utr_67890",
    };

    const res = checkDuplicateStatus([existingConfirmed], candidateDifferentUtr, now);
    expect(res.isDuplicate).toBe(false);
    expect(res.isPossibleDuplicate).toBe(true);
    expect(res.existingId).toBe("tx-1");
  });

  test("both generic merchants with same amount and window route as possibleDuplicate", () => {
    const existingGeneric: Transaction = {
      ...existingConfirmed,
      id: "tx-generic",
      merchant: "Bank Debit",
    };

    const candidateGeneric: ParsedTransaction = {
      amount: 500,
      merchant: "UPI Payment",
      paymentApp: "com.sbi.upi",
      sourceType: "bank",
      merchantConfidence: "low",
      confidence: 0.4,
    };

    const res = checkDuplicateStatus([existingGeneric], candidateGeneric, now);
    expect(res.isDuplicate).toBe(false);
    expect(res.isPossibleDuplicate).toBe(true);
    expect(res.existingId).toBe("tx-generic");
  });
});
