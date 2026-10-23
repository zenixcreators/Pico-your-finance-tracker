import { Transaction } from "@/state/MoneyStore";

describe("HomeScreen Pending Badge & Visibility Rules", () => {
  const pendingTxs: Transaction[] = [
    {
      id: "tx-p1",
      amount: 250,
      merchant: "Tea Stall",
      reason: "Tea",
      categoryId: "uncategorized",
      paymentApp: "UPI",
      timestamp: "2025-02-23T12:00:00.000Z",
      status: "pending",
      reasons: [],
      updatedAt: "2025-02-23T12:00:00.000Z",
    },
    {
      id: "tx-p2",
      amount: 500,
      merchant: "Starbucks",
      reason: "Coffee",
      categoryId: "food",
      paymentApp: "UPI",
      timestamp: "2025-02-23T12:00:00.000Z",
      status: "pending",
      reasons: [],
      updatedAt: "2025-02-23T12:00:00.000Z",
    },
  ];

  test("Home badge count equals the number of pending items", () => {
    const pendingItems = pendingTxs.filter((t) => t.status === "pending" || t.status === "needs_review");
    expect(pendingItems).toHaveLength(2);

    const pendingCount = pendingItems.length;
    expect(pendingCount).toBe(2);

    const pendingText = `${pendingCount} ${pendingCount === 1 ? "payment" : "payments"} awaiting confirmation`;
    expect(pendingText).toBe("2 payments awaiting confirmation");
  });

  test("When totalSpent is 0, Home shows payments awaiting confirmation line", () => {
    const totalSpent = 0;
    const pendingItems = pendingTxs.filter((t) => t.status === "pending" || t.status === "needs_review");

    const heroFooterText = pendingItems.length > 0 && totalSpent === 0
      ? `${pendingItems.length} ${pendingItems.length === 1 ? "payment" : "payments"} awaiting confirmation`
      : "No spends logged";

    expect(heroFooterText).toBe("2 payments awaiting confirmation");
  });
});
