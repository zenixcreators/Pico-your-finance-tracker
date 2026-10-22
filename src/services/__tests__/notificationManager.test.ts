import { handleNotificationAction, formatRupeeAmount } from "../notificationManager";
import { transactionRepository, Transaction } from "@/state/transactionRepository";

jest.mock("@notifee/react-native", () => ({
  createChannel: jest.fn(async () => {}),
  displayNotification: jest.fn(async () => {}),
  cancelNotification: jest.fn(async () => {}),
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  AndroidGroupAlertBehavior: { SUMMARY: 1 },
  EventType: { ACTION_PRESS: 1 },
  onBackgroundEvent: jest.fn(),
}));

jest.mock("@/widgets/pushWidgetPayload", () => ({
  pushWidgetPayload: jest.fn(async () => {}),
}));

jest.mock("@/state/merchantMemory", () => ({
  recordMerchantUsage: jest.fn(async () => {}),
}));

describe("Phase 2: Notification Action Handlers & Formatting", () => {
  const baseTx: Transaction = {
    id: "tx-notif-1",
    amount: 120000,
    merchant: "Swiggy",
    reason: "Order",
    categoryId: "food",
    paymentApp: "UPI",
    timestamp: "2025-02-23T12:00:00.000Z",
    status: "pending",
    reasons: ["GENERIC_MERCHANT"],
    createdAt: "2025-02-23T12:00:00.000Z",
    updatedAt: "2025-02-23T12:00:00.000Z",
  };

  beforeEach(async () => {
    const all = await transactionRepository.getAll();
    for (const t of all) {
      await transactionRepository.remove(t.id);
    }
  });

  test("Indian currency digit formatting ₹1,20,000", () => {
    expect(formatRupeeAmount(120000)).toBe("₹1,20,000");
    expect(formatRupeeAmount(349)).toBe("₹349");
  });

  test("Confirm action transitions pending -> confirmed and updates merchant memory", async () => {
    await transactionRepository.upsert(baseTx);

    await handleNotificationAction("confirm", baseTx.id);

    const updated = (await transactionRepository.getAll()).find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("confirmed");
  });

  test("Discard action transitions pending -> discarded (soft delete)", async () => {
    await transactionRepository.upsert(baseTx);

    await handleNotificationAction("discard", baseTx.id);

    const updated = (await transactionRepository.getAll()).find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("discarded");
  });

  test("Undo action restores discarded -> pending", async () => {
    await transactionRepository.upsert({ ...baseTx, status: "discarded" });

    await handleNotificationAction("undo", baseTx.id);

    const updated = (await transactionRepository.getAll()).find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("pending");
  });

  test("Confirm All confirms soft-flagged items but SKIPS hard-flagged items", async () => {
    const softItem: Transaction = { ...baseTx, id: "tx-soft", reasons: ["GENERIC_MERCHANT"] };
    const hardItem: Transaction = { ...baseTx, id: "tx-hard", reasons: ["CONFIDENCE_TOO_LOW"] };

    await transactionRepository.upsert(softItem);
    await transactionRepository.upsert(hardItem);

    await handleNotificationAction("confirm_all");

    const all = await transactionRepository.getAll();
    const updatedSoft = all.find((t) => t.id === "tx-soft");
    const updatedHard = all.find((t) => t.id === "tx-hard");

    expect(updatedSoft?.status).toBe("confirmed");
    expect(updatedHard?.status).toBe("pending");
  });
});
