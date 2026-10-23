import AsyncStorage from "@react-native-async-storage/async-storage";
import { headlessNotificationHandler } from "../registerHeadless";
import { transactionRepository } from "@/state/transactionRepository";
import { postPendingPaymentNotification } from "@/services/notificationManager";

jest.mock("@/widgets/pushWidgetPayload", () => ({
  pushWidgetPayload: jest.fn(async () => {}),
}));

jest.mock("@/services/notificationManager", () => ({
  postPendingPaymentNotification: jest.fn(async () => {}),
  updateSummaryNotification: jest.fn(async () => {}),
}));

describe("Phase 1: Registered Headless Handler Rules (Every capture is pending)", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem("pico:tx:v2:migrated", "true");
    await transactionRepository.ensureMigrated();
    const all = await transactionRepository.getAll();
    for (const t of all) {
      await transactionRepository.remove(t.id);
    }
    jest.clearAllMocks();
  });

  test("clear debit (Paid ₹731 to Tea Stall) -> one pending transaction, one notification, zero confirmed", async () => {
    const payload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Payment Sent",
      text: "Paid ₹731 to Tea Stall via PhonePe UPI Ref 987654321012",
      postTime: 1700000000000,
      key: "key-clear-1",
    };

    const res = await headlessNotificationHandler(payload);

    expect(res).not.toBeNull();
    expect(res?.status).toBe("pending");
    expect(res?.amount).toBe(731);

    const all = await transactionRepository.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].status).toBe("pending");

    const confirmedCount = all.filter((t) => t.status === "confirmed").length;
    expect(confirmedCount).toBe(0);

    expect(postPendingPaymentNotification).toHaveBeenCalledTimes(1);
  });

  test("low-confidence debit -> one pending transaction, one notification", async () => {
    const lowConfidencePayload = {
      app: "SBI Bank",
      packageName: "com.sbi.upi",
      title: "Bank Debit",
      text: "INR 200.00 debited from A/c xx1234 on 23-Feb-25 Ref 112233445566",
      postTime: 1700000000000,
      key: "key-low-conf-1",
    };

    const res = await headlessNotificationHandler(lowConfidencePayload);
    expect(res).not.toBeNull();
    expect(res?.status).toBe("pending");

    const all = await transactionRepository.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].status).toBe("pending");

    expect(postPendingPaymentNotification).toHaveBeenCalledTimes(1);
  });

  test("duplicate delivery -> no second transaction, no second notification", async () => {
    const payload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Paid",
      text: "Paid ₹500 to Swiggy via PhonePe UPI Ref 987654321012",
      postTime: 1700000000000,
      key: "key-concurrent-1",
    };

    await headlessNotificationHandler(payload);
    await headlessNotificationHandler(payload); // Second duplicate call

    const all = await transactionRepository.getAll();
    expect(all).toHaveLength(1);
    expect(postPendingPaymentNotification).toHaveBeenCalledTimes(1); // No second notification
  });

  test("unparseable text and com.pico.app -> nothing saved or posted", async () => {
    const unparseablePayload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Hello",
      text: "Welcome back to PhonePe app",
      postTime: 1700000000000,
      key: "key-unparseable",
    };

    const picoOwnPayload = {
      app: "Pico",
      packageName: "com.pico.app",
      title: "Payment Saved",
      text: "Saved ₹500 to Swiggy",
      postTime: 1700000000000,
      key: "key-pico-own",
    };

    const res1 = await headlessNotificationHandler(unparseablePayload);
    const res2 = await headlessNotificationHandler(picoOwnPayload);

    expect(res1).toBeNull();
    expect(res2).toBeNull();

    const all = await transactionRepository.getAll();
    expect(all).toHaveLength(0);
    expect(postPendingPaymentNotification).not.toHaveBeenCalled();
  });

  test("a WhatsApp-style delivery gives nothing", async () => {
    const whatsAppPayload = {
      app: "WhatsApp",
      packageName: "com.whatsapp",
      title: "Group Chat",
      text: "Rahul: I paid 500 rupees for lunch today",
      postTime: 1700000000000,
      key: "key-wa-1",
    };

    const res = await headlessNotificationHandler(whatsAppPayload);
    expect(res).toBeNull();

    const all = await transactionRepository.getAll();
    expect(all).toHaveLength(0);
    expect(postPendingPaymentNotification).not.toHaveBeenCalled();
  });
});
