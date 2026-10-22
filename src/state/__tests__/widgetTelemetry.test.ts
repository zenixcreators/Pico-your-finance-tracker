import AsyncStorage from "@react-native-async-storage/async-storage";
import { updateWidgetTelemetry } from "../../../App";
import { transactionRepository, Transaction } from "../transactionRepository";

describe("Widget Telemetry & Headless Task Integration", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    await transactionRepository.ensureMigrated();
  });

  test("widget update after headless write computes confirmed-only today's total", async () => {
    const todayISO = new Date().toISOString();

    const confirmedTx: Transaction = {
      id: "tx-today-1",
      amount: 1200,
      refundedAmount: 200, // Net = 1000
      merchant: "Amazon",
      reason: "Shopping",
      categoryId: "shopping",
      paymentApp: "UPI",
      timestamp: todayISO,
      status: "confirmed",
      updatedAt: todayISO,
    };

    const needsReviewTx: Transaction = {
      id: "tx-today-2",
      amount: 5000, // Should be EXCLUDED because needs_review
      merchant: "Bank Debit",
      reason: "Unknown",
      categoryId: "uncategorized",
      paymentApp: "UPI",
      timestamp: todayISO,
      status: "needs_review",
      updatedAt: todayISO,
    };

    await transactionRepository.upsert(confirmedTx);
    await transactionRepository.upsert(needsReviewTx);

    const netTodayTotal = await updateWidgetTelemetry();

    // Today net total should be 1000 (1200 - 200), ignoring 5000 needs_review
    expect(netTodayTotal).toBe(1000);
  });
});
