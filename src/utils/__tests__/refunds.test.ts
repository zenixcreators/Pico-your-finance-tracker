import { applyRefundToMatchingTransaction } from "../refunds";
import { Transaction } from "@/state/transactionRepository";
import { ParsedRefund } from "../notificationParser";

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
    };

    const updated = applyRefundToMatchingTransaction([baseTx], refund);
    expect(updated).not.toBeNull();
    expect(updated?.id).toBe("tx-100");
    expect(updated?.refundedAmount).toBe(450);
  });

  test("ignores refund if no matching transaction is found", () => {
    const refund: ParsedRefund = {
      amount: 450,
      merchant: "Unknown Store",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const updated = applyRefundToMatchingTransaction([baseTx], refund);
    expect(updated).toBeNull();
  });

  test("ignores refund if refund amount exceeds available net amount", () => {
    const refund: ParsedRefund = {
      amount: 2000, // Exceeds 1000
      merchant: "Zomato",
      timestamp: new Date().toISOString(),
      paymentApp: "com.phonepe.app",
    };

    const updated = applyRefundToMatchingTransaction([baseTx], refund);
    expect(updated).toBeNull();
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

    const updated = applyRefundToMatchingTransaction([oldTx], refund);
    expect(updated).toBeNull();
  });
});
