import {
  Transaction,
  validateStatusTransition,
  filterConfirmedSpending,
  calculatePendingTotal,
  purgeOldDiscarded,
} from "../transactionRepository";

describe("Phase 1: Transaction State Machine & Totals", () => {
  const baseTx: Transaction = {
    id: "tx-1",
    amount: 500,
    merchant: "Swiggy",
    reason: "Food order",
    categoryId: "food",
    paymentApp: "UPI",
    timestamp: "2025-02-23T12:00:00.000Z",
    status: "pending",
    reasons: ["GENERIC_MERCHANT"],
    deliveryKey: "key-123",
    createdAt: "2025-02-23T12:00:00.000Z",
    updatedAt: "2025-02-23T12:00:00.000Z",
  };

  test("allows valid transitions: pending -> confirmed, pending -> discarded", () => {
    expect(validateStatusTransition("pending", "confirmed", "notification")).toBe(true);
    expect(validateStatusTransition("pending", "discarded", "notification")).toBe(true);
    expect(validateStatusTransition("pending", "discarded", "ui")).toBe(true);
  });

  test("allows pending -> pending (edited but not saved)", () => {
    expect(validateStatusTransition("pending", "pending", "ui")).toBe(true);
  });

  test("allows discarded -> pending (restore) within 7 days", () => {
    expect(validateStatusTransition("discarded", "pending", "ui")).toBe(true);
  });

  test("DISALLOWS confirmed -> discarded from notification, but ALLOWS from UI", () => {
    expect(validateStatusTransition("confirmed", "discarded", "notification")).toBe(false);
    expect(validateStatusTransition("confirmed", "discarded", "ui")).toBe(true);
  });

  test("idempotent transition to same status is allowed no-op", () => {
    expect(validateStatusTransition("confirmed", "confirmed", "notification")).toBe(true);
    expect(validateStatusTransition("discarded", "discarded", "notification")).toBe(true);
  });

  test("spending totals include ONLY confirmed items", () => {
    const list: Transaction[] = [
      { ...baseTx, id: "tx-1", amount: 500, status: "confirmed" },
      { ...baseTx, id: "tx-2", amount: 300, status: "pending" },
      { ...baseTx, id: "tx-3", amount: 200, status: "discarded" },
    ];

    const confirmed = filterConfirmedSpending(list);
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].amount).toBe(500);

    const pendingSum = calculatePendingTotal(list);
    expect(pendingSum).toBe(300);
  });

  test("purgeOldDiscarded removes discarded items older than 7 days", () => {
    const nowMs = new Date("2025-02-23T12:00:00.000Z").getTime();
    const EIGHT_DAYS_AGO = new Date(nowMs - 8 * 24 * 60 * 60 * 1000).toISOString();
    const TWO_DAYS_AGO = new Date(nowMs - 2 * 24 * 60 * 60 * 1000).toISOString();

    const list: Transaction[] = [
      { ...baseTx, id: "tx-old", status: "discarded", discardedAt: EIGHT_DAYS_AGO },
      { ...baseTx, id: "tx-recent", status: "discarded", discardedAt: TWO_DAYS_AGO },
      { ...baseTx, id: "tx-pending", status: "pending" },
    ];

    const purged = purgeOldDiscarded(list, nowMs);
    expect(purged.map((t) => t.id)).toEqual(["tx-recent", "tx-pending"]);
  });
});
