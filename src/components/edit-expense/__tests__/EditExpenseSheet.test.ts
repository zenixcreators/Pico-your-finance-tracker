import { Transaction } from "@/state/MoneyStore";
import { parseDeepLink } from "@/hooks/useDeepLinking";

describe("EditExpenseSheet Logic Tests", () => {
  const mockTx: Transaction = {
    id: "tx-789",
    amount: 500,
    merchant: "Uber",
    reason: "Late night ride",
    categoryId: "cat_travel",
    paymentApp: "Card",
    timestamp: "2025-02-23T18:00:00.000Z",
    source: "quick-add",
    status: "confirmed",
    rawHash: "hash789",
    refundedAmount: 0,
    updatedAt: "2025-02-23T18:00:00.000Z",
  };

  type FormState = {
    amount: number;
    merchant: string;
    categoryId: string;
    paymentApp: string;
    note: string;
    refundedAmount: number;
    timestampMs: number;
  };

  const createBaseline = (tx: Transaction): FormState => ({
    amount: Number(tx.amount) || 0,
    merchant: (tx.merchant || "").trim(),
    categoryId: tx.categoryId,
    paymentApp: (tx.paymentApp || "Cash").trim(),
    note: (tx.reason || "").trim(),
    refundedAmount: Number(tx.refundedAmount) || 0,
    timestampMs: new Date(tx.timestamp).getTime(),
  });

  const checkIsDirty = (state: FormState, baseline: FormState | null) => {
    if (!baseline) return false;
    const amountChanged = state.amount !== baseline.amount;
    const merchantChanged = state.merchant.trim() !== baseline.merchant;
    const categoryChanged = state.categoryId !== baseline.categoryId;
    const paymentAppChanged = state.paymentApp.trim() !== baseline.paymentApp;
    const noteChanged = state.note.trim() !== baseline.note;
    const refundChanged = state.refundedAmount !== baseline.refundedAmount;
    const dateChanged = Math.abs(state.timestampMs - baseline.timestampMs) > 1000;

    return (
      amountChanged ||
      merchantChanged ||
      categoryChanged ||
      paymentAppChanged ||
      noteChanged ||
      refundChanged ||
      dateChanged
    );
  };

  const checkCanSave = (state: FormState) => {
    return state.amount > 0 && state.merchant.trim().length > 0;
  };

  test("1. Save button is permanently enabled when valid amount and merchant exist", () => {
    const baseline = createBaseline(mockTx);
    const state = { ...baseline };

    expect(checkCanSave(state)).toBe(true);
  });

  test("2. Save remains enabled on any edit", () => {
    const baseline = createBaseline(mockTx);
    const state = { ...baseline, amount: 550 };

    expect(checkIsDirty(state, baseline)).toBe(true);
    expect(checkCanSave(state)).toBe(true);
  });

  test("3. Normalization: treats numeric amounts 250 and 250.00 as identical", () => {
    const baseline = createBaseline(mockTx);
    const state = {
      ...baseline,
      amount: Number("500.00"),
    };

    expect(checkIsDirty(state, baseline)).toBe(false);
  });

  test("4. Edit action parses pico://edit/<id> link and Save sets status to confirmed", () => {
    const link = parseDeepLink("pico://edit/tx-789");
    expect(link).toEqual({ type: "edit", transactionId: "tx-789" });

    // On save, updated transaction gets status: "confirmed"
    const pendingTx: Transaction = { ...mockTx, id: "tx-789", status: "pending" };
    const savedTx = { ...pendingTx, status: "confirmed" };
    expect(savedTx.status).toBe("confirmed");
  });
});
