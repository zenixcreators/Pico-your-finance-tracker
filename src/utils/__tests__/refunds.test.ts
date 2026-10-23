import { applyRefundToMatchingTransaction } from "../refunds";
import { Transaction } from "@/state/transactionRepository";
import { ParsedRefund, parseRefund } from "../notificationParser";

describe("Phase 5: Refund and Reversal Matching", () => {
  const baseTx: Transaction = {
    id: "tx-100",
    amount: 1000,
    merchant: "Zomato",
    reason: "Food",
    categoryId: "food",
    paymentApp: "UPI",
    timestamp: new Date().toISOString(),
    status: "confirmed",
    refundedAmount: 0,
    updatedAt: new Date().toISOString(),
  };

  test("matches refund to confirmed transaction within 30 days and updates refundedAmount", () => {
    const refund: ParsedRefund = {
      amount: 450,
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
      rawHash: "hash-123",
    };

    const result = applyRefundToMatchingTransaction([baseTx], refund);
    expect(result).not.toBeNull();
    expect(result?.updatedTx?.id).toBe("tx-100");
    expect(result?.updatedTx?.refundedAmount).toBe(450);
  });

  test("a repeated refund applies once", () => {
    const refund: ParsedRefund = {
      amount: 450,
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
      rawHash: "hash-repeat-1",
    };

    const firstPass = applyRefundToMatchingTransaction([baseTx], refund);
    expect(firstPass?.updatedTx?.refundedAmount).toBe(450);

    const updatedTxList = [firstPass!.updatedTx!];
    const secondPass = applyRefundToMatchingTransaction(updatedTxList, refund);
    // Second pass detects duplicate refund hash and does NOT add 450 again
    expect(secondPass?.alreadyApplied).toBe(true);
    expect(secondPass?.updatedTx?.refundedAmount).toBe(450);
  });

  test("two same-value purchases create a review item and are not auto-applied", () => {
    const tx1: Transaction = { ...baseTx, id: "tx-val-1", amount: 500 };
    const tx2: Transaction = { ...baseTx, id: "tx-val-2", amount: 500 };

    const refund: ParsedRefund = {
      amount: 500,
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const result = applyRefundToMatchingTransaction([tx1, tx2], refund);
    expect(result?.ambiguous).toBe(true);
    expect(result?.updatedTx).toBeUndefined();
  });

  test("a refund against a pending charge links", () => {
    const pendingTx: Transaction = { ...baseTx, id: "tx-pending-1", status: "pending" };

    const refund: ParsedRefund = {
      amount: 300,
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const result = applyRefundToMatchingTransaction([pendingTx], refund);
    expect(result?.updatedTx?.id).toBe("tx-pending-1");
    expect(result?.updatedTx?.refundedAmount).toBe(300);
  });

  test("cashback is not a refund", () => {
    const text = "Cashback of Rs 50 credited for your PhonePe transaction";
    const refund = parseRefund(text, "PhonePe");
    expect(refund).toBeNull();
  });

  test("ignores refund if no matching transaction is found", () => {
    const refund: ParsedRefund = {
      amount: 450,
      merchant: "Unknown Store",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const result = applyRefundToMatchingTransaction([baseTx], refund);
    expect(result).toBeNull();
  });

  test("ignores refund if refund amount exceeds available net amount", () => {
    const refund: ParsedRefund = {
      amount: 2000, // Exceeds 1000
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const result = applyRefundToMatchingTransaction([baseTx], refund);
    expect(result).toBeNull();
  });

  test("ignores transaction older than 30 days", () => {
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 35);

    const oldTx: Transaction = {
      ...baseTx,
      timestamp: oldDate.toISOString(),
    };

    const refund: ParsedRefund = {
      amount: 450,
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const result = applyRefundToMatchingTransaction([oldTx], refund);
    expect(result).toBeNull();
  });
});
