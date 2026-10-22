import { evaluatePicoState } from "../picoState";
import { getWidgetMessage } from "../messages";
import { resolvePicoAsset } from "../picoAssets";
import { buildPicoWidgetPayload } from "../buildWidgetData";
import { transactionRepository } from "../../state/transactionRepository";
import AsyncStorage from "@react-native-async-storage/async-storage";
import stateCases from "./stateCases.json";

describe("Pico Widget State Evaluator & Fixtures", () => {
  stateCases.forEach((testCase) => {
    test(testCase.description, () => {
      const result = evaluatePicoState(testCase.inputs as any);
      expect(result.state).toBe(testCase.expectedState);
      expect(result.mood).toBe(testCase.expectedMood);
    });
  });

  test("evaluator ratio boundaries (0.60, 0.80, 1.00, 1.10, 1.30)", () => {
    // 0.60 -> UNDER_HIGH
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 60, dailyTarget: 100 }).state).toBe("UNDER_HIGH");
    // 0.61 -> UNDER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 61, dailyTarget: 100 }).state).toBe("UNDER");
    // 0.80 -> UNDER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 80, dailyTarget: 100 }).state).toBe("UNDER");
    // 0.81 -> NEAR_LIMIT
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 81, dailyTarget: 100 }).state).toBe("NEAR_LIMIT");
    // 1.00 -> NEAR_LIMIT
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 100, dailyTarget: 100 }).state).toBe("NEAR_LIMIT");
    // 1.01 -> SLIGHTLY_OVER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 101, dailyTarget: 100 }).state).toBe("SLIGHTLY_OVER");
    // 1.10 -> SLIGHTLY_OVER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 110, dailyTarget: 100 }).state).toBe("SLIGHTLY_OVER");
    // 1.11 -> OVER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 111, dailyTarget: 100 }).state).toBe("OVER");
    // 1.30 -> OVER
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 130, dailyTarget: 100 }).state).toBe("OVER");
    // 1.31 -> CRITICAL
    expect(evaluatePicoState({ hasAnyTransactions: true, todaySpend: 131, dailyTarget: 100 }).state).toBe("CRITICAL");
  });

  test("streak logic (2 days vs 3 days)", () => {
    // 2 days -> not STREAK state
    expect(
      evaluatePicoState({ hasAnyTransactions: true, todaySpend: 50, dailyTarget: 100, consecutiveDaysAtOrUnderTarget: 2 }).state
    ).toBe("UNDER_HIGH");

    // 3 days -> STREAK state (proud)
    const result3 = evaluatePicoState({ hasAnyTransactions: true, todaySpend: 50, dailyTarget: 100, consecutiveDaysAtOrUnderTarget: 3 });
    expect(result3.state).toBe("STREAK");
    expect(result3.mood).toBe("proud");
  });
});

describe("Pico Widget Messages & Assets", () => {
  test("deterministic message selection by dayOfYear", () => {
    const msg1 = getWidgetMessage("UNDER_HIGH", 100);
    const msg2 = getWidgetMessage("UNDER_HIGH", 100);
    expect(msg1).toBe(msg2);

    const msgPrivacy = getWidgetMessage("UNDER_HIGH", 100, true);
    expect(msgPrivacy).toBe("Comfortably within target.");
  });

  test("asset fallback for missing asset", () => {
    expect(resolvePicoAsset("happy")).toBe("pico_happy");
    expect(resolvePicoAsset("non_existent" as any)).toBe("pico_happy");
  });
});

describe("Pico Widget Payload Builder", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test("builds payload with confirmed transactions, deducting refunds and excluding unconfirmed", async () => {
    const now = new Date();
    const todayStr = now.toISOString();

    // Store settings
    await AsyncStorage.setItem(
      "pico:v1",
      JSON.stringify({
        settings: { dailyLimit: 1000, monthlyBudget: 30000, privacyMode: false },
      })
    );

    // Save transactions directly to repository
    await transactionRepository.upsert({
      id: "tx-test-1",
      amount: 500,
      refundedAmount: 100, // Net 400
      merchant: "Swiggy",
      paymentApp: "UPI",
      reason: "Food",
      categoryId: "food",
      timestamp: todayStr,
      updatedAt: todayStr,
      status: "confirmed",
    });

    await transactionRepository.upsert({
      id: "tx-test-2",
      amount: 800,
      merchant: "Unknown",
      paymentApp: "UPI",
      reason: "Pending",
      categoryId: "general",
      timestamp: todayStr,
      updatedAt: todayStr,
      status: "needs_review", // Excluded!
    });

    const payload = await buildPicoWidgetPayload();

    expect(payload.version).toBe(1);
    expect(payload.dailyTarget).toBe(1000);
    expect(payload.hasAnyTransactions).toBe(true);

    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(payload.dailyTotals[todayKey]).toBe(400); // 500 - 100
  });
});
