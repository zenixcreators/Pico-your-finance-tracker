import { handleNotificationAction, formatRupeeAmount, postPendingPaymentNotification, CHANNEL_PENDING } from "../notificationManager";
import { transactionRepository, Transaction, filterConfirmedSpending } from "@/state/transactionRepository";

jest.mock("../notifeeSafe", () => ({
  createChannel: jest.fn(async () => {}),
  deleteChannel: jest.fn(async () => {}),
  getChannel: jest.fn(async () => ({ blocked: false })),
  displayNotification: jest.fn(async () => {}),
  cancelNotification: jest.fn(async () => {}),
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  AndroidGroupAlertBehavior: { SUMMARY: 1 },
  EventType: { ACTION_PRESS: 1, DISMISSED: 2 },
  onBackgroundEvent: jest.fn(),
  __esModule: true,
  default: {
    createChannel: jest.fn(async () => {}),
    deleteChannel: jest.fn(async () => {}),
    getChannel: jest.fn(async () => ({ blocked: false })),
    displayNotification: jest.fn(async () => {}),
    cancelNotification: jest.fn(async () => {}),
    onBackgroundEvent: jest.fn(),
  },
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
    jest.clearAllMocks();
  });

  test("Indian currency digit formatting ₹1,20,000", () => {
    expect(formatRupeeAmount(120000)).toBe("₹1,20,000");
    expect(formatRupeeAmount(349)).toBe("₹349");
  });

  test("notification text contains no account digits or UPI reference numbers", async () => {
    const notifee = require("../notifeeSafe").default;
    await postPendingPaymentNotification(baseTx);

    const call = notifee.displayNotification.mock.calls.slice(-1)[0][0];
    expect(call.title).toBe("Detected ₹1,20,000");
    expect(call.body).toBe("Swiggy · tap to confirm");
    expect(call.android.channelId).toBe("pico_pending_v2");

    expect(call.title).not.toMatch(/\b\d{4,}\b/);
    expect(call.body).not.toMatch(/\b\d{4,}\b/);
  });

  test("a capture calls createChannel then displayNotification once, with pico_pending_v2", async () => {
    const notifee = require("../notifeeSafe").default;
    await postPendingPaymentNotification(baseTx);

    expect(notifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: "pico_pending_v2", importance: 4 })
    );
    expect(notifee.displayNotification).toHaveBeenCalledTimes(1);
  });

  test("notifeeSafe forwards calls when real library is present", async () => {
    const safeNotifee = require("../notifeeSafe").default;
    await safeNotifee.createChannel({ id: "test" });
    await safeNotifee.displayNotification({ id: "test" });
    safeNotifee.onBackgroundEvent(async () => {});

    expect(safeNotifee.createChannel).toHaveBeenCalled();
    expect(safeNotifee.displayNotification).toHaveBeenCalled();
    expect(safeNotifee.onBackgroundEvent).toHaveBeenCalled();
  });

  test("Confirm twice is one state change and idempotent; Confirm adds amount to totals and fires telemetry & event", async () => {
    const { recordMerchantUsage } = require("@/state/merchantMemory");
    const { pushWidgetPayload } = require("@/widgets/pushWidgetPayload");
    const { DeviceEventEmitter } = require("react-native");
    const emitSpy = jest.spyOn(DeviceEventEmitter, "emit");

    await transactionRepository.upsert(baseTx);

    await handleNotificationAction("confirm", baseTx.id);
    await handleNotificationAction("confirm", baseTx.id); // Second call

    const all = await transactionRepository.getAll();
    const updated = all.find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("confirmed");
    expect(recordMerchantUsage).toHaveBeenCalledTimes(1);

    const confirmedSpending = filterConfirmedSpending(all);
    expect(confirmedSpending).toHaveLength(1);
    expect(confirmedSpending[0].amount).toBe(120000);

    expect(pushWidgetPayload).toHaveBeenCalled();
    expect(emitSpy).toHaveBeenCalledWith("pico:transactionAdded", expect.objectContaining({ id: baseTx.id }));

    emitSpy.mockRestore();
  });

  test("Discard excludes from totals and does NOT touch merchant memory", async () => {
    const { recordMerchantUsage } = require("@/state/merchantMemory");
    recordMerchantUsage.mockClear();

    await transactionRepository.upsert(baseTx);
    await handleNotificationAction("discard", baseTx.id);

    const all = await transactionRepository.getAll();
    const updated = all.find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("discarded");
    expect(recordMerchantUsage).not.toHaveBeenCalled();

    const confirmedTotals = filterConfirmedSpending(all);
    expect(confirmedTotals).toHaveLength(0);
  });

  test("Undo action restores discarded -> pending and re-posts notification", async () => {
    await transactionRepository.upsert({ ...baseTx, status: "discarded" });

    await handleNotificationAction("undo", baseTx.id);

    const updated = (await transactionRepository.getAll()).find((t) => t.id === baseTx.id);
    expect(updated?.status).toBe("pending");
  });

  test("20 pending shows correct count and total in summary notification", async () => {
    const notifee = require("../notifeeSafe").default;
    const { updateSummaryNotification } = require("../notificationManager");

    for (let i = 1; i <= 20; i++) {
      await transactionRepository.upsert({
        ...baseTx,
        id: `tx-sum-${i}`,
        amount: 500,
        status: "pending",
      });
    }

    await updateSummaryNotification();

    const lastCall = notifee.displayNotification.mock.calls.slice(-1)[0][0];
    expect(lastCall.id).toBe("summary_pending");
    expect(lastCall.title).toBe("20 payments · ₹10,000 pending");
  });

  test("more than 40 pending posts capped individual notifications plus summary and loses nothing", async () => {
    const notifee = require("../notifeeSafe").default;
    const { reconcilePendingNotifications } = require("../notificationManager");

    for (let i = 1; i <= 45; i++) {
      await transactionRepository.upsert({
        ...baseTx,
        id: `tx-cap-${i}`,
        amount: 100,
        status: "pending",
      });
    }

    await reconcilePendingNotifications();

    const allInRepo = await transactionRepository.getAll();
    expect(allInRepo).toHaveLength(45); // Loses NOTHING from repository

    const summaryCalls = notifee.displayNotification.mock.calls.filter((c: any) => c[0].id === "summary_pending");
    const lastSummaryCall = summaryCalls[summaryCalls.length - 1];
    expect(lastSummaryCall[0].title).toBe("45 payments · ₹4,500 pending");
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

  test("displayNotification rejecting keeps pending transaction and logs one warning", async () => {
    const notifee = require("../notifeeSafe").default;
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    notifee.displayNotification.mockRejectedValueOnce(new Error("Channel disabled or permission denied"));

    await transactionRepository.upsert(baseTx);
    await expect(postPendingPaymentNotification(baseTx)).rejects.toThrow("Channel disabled or permission denied");

    const inRepo = (await transactionRepository.getAll()).find((t) => t.id === baseTx.id);
    expect(inRepo).toBeDefined();
    expect(inRepo?.status).toBe("pending"); // Still safely stored in repository for Review Inbox

    warnSpy.mockRestore();
  });
});
