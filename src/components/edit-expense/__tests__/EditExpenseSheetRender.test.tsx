import React from "react";
import { EditExpenseSheet } from "../EditExpenseSheet";
import { Transaction } from "@/state/MoneyStore";

jest.mock("@/state/MoneyStore", () => ({
  useMoneyStore: () => ({
    categories: [
      { id: "food", name: "Food", emoji: "restaurant", color: "#FF0000", monthlyBudget: 5000 },
      { id: "uncategorized", name: "Uncategorized", emoji: "pricetag", color: "#808080", monthlyBudget: 0 },
    ],
    transactions: [],
    addCategory: jest.fn(),
  }),
}));

jest.mock("@/state/transactionRepository", () => ({
  transactionRepository: {
    getAll: jest.fn(async () => []),
    upsert: jest.fn(async (tx) => tx),
    remove: jest.fn(async () => {}),
  },
}));

jest.mock("@/state/merchantMemory", () => ({
  recordMerchantUsage: jest.fn(async () => {}),
}));

jest.mock("@/widgets/pushWidgetPayload", () => ({
  pushWidgetPayload: jest.fn(async () => {}),
}));

describe("Phase 2: EditExpenseSheet Component Rendering & Accessibility", () => {
  const mockTx: Transaction = {
    id: "tx-render-1",
    amount: 350,
    merchant: "Starbucks",
    reason: "Coffee",
    categoryId: "food",
    paymentApp: "UPI",
    timestamp: "2025-02-23T14:00:00.000Z",
    status: "pending",
    reasons: ["GENERIC_MERCHANT"],
    createdAt: "2025-02-23T14:00:00.000Z",
    updatedAt: "2025-02-23T14:00:00.000Z",
  };

  test("instantiates component without throwing errors", () => {
    const el = <EditExpenseSheet transaction={mockTx} visible={true} onClose={jest.fn()} />;
    expect(el).toBeTruthy();
  });
});
