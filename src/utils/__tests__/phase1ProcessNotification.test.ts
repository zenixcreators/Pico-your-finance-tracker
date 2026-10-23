import { processNotification, ProcessNotificationDeps } from "../processNotification";
import { Transaction } from "@/state/transactionRepository";

class TestMutex {
  private queue: Promise<any> = Promise.resolve();
  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(
      () => task(),
      () => task()
    );
    this.queue = next.then(
      () => {},
      () => {}
    );
    return next;
  }
}

describe("Phase 1: processNotification Unit & Integration Tests", () => {
  let savedTxs: Transaction[] = [];
  const testMutex = new TestMutex();

  const mockRepo = {
    ensureMigrated: jest.fn(async () => {}),
    getAll: jest.fn(async () => savedTxs),
    upsert: jest.fn(async (tx: Transaction) => {
      savedTxs.push(tx);
      return tx;
    }),
    ingest: jest.fn(async (deliveryKey: string, builder: () => Promise<Transaction | null>) => {
      return testMutex.run(async () => {
        const existing = savedTxs.find((t) => t.deliveryKey === deliveryKey);
        if (existing) return existing;
        const created = await builder();
        if (created) savedTxs.push(created);
        return created;
      });
    }),
  };

  const mockDeps: ProcessNotificationDeps = {
    repository: mockRepo as any,
    clock: { now: () => 1700000000000, isoNow: () => "2025-02-23T12:00:00.000Z" },
    merchantMemory: { getMap: async () => ({}) },
    notifier: { postPendingNotification: jest.fn(), cancelNotification: jest.fn() },
    logger: { log: jest.fn() },
    widgets: { updateTelemetry: jest.fn(async () => 0) },
    events: { emitTransactionAdded: jest.fn() },
    ownPackageName: "com.pico.app",
    isDebug: false,
  };

  beforeEach(() => {
    savedTxs = [];
    jest.clearAllMocks();
  });

  test("calls repository.ensureMigrated() before reading transactions", async () => {
    const payload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Paid",
      text: "Paid ₹500 to Swiggy via PhonePe UPI Ref 123456789012",
      postTime: 1700000000000,
      key: "key-1",
    };

    await processNotification(mockDeps, payload);
    expect(mockRepo.ensureMigrated).toHaveBeenCalled();
  });

  test("calls widgets.updateTelemetry and events.emitTransactionAdded on save", async () => {
    const payload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Paid",
      text: "Paid ₹500 to Swiggy via PhonePe UPI Ref 123456789012",
      postTime: 1700000000000,
      key: "key-2",
    };

    await processNotification(mockDeps, payload);
    expect(mockDeps.widgets.updateTelemetry).toHaveBeenCalled();
    expect(mockDeps.events.emitTransactionAdded).toHaveBeenCalled();
  });

  test("isOwnAppPackage ignores exact com.pico.app only and does NOT ignore com.sbi.upi", async () => {
    const picoApp = {
      app: "Pico",
      packageName: "com.pico.app",
      text: "Paid ₹500 to Swiggy",
      postTime: 1700000000000,
      key: "key-pico",
    };

    const sbiUpi = {
      app: "SBI UPI",
      packageName: "com.sbi.upi",
      text: "Paid ₹500 to Swiggy via UPI Ref 999888777666",
      postTime: 1700000000000,
      key: "key-sbi",
    };

    await processNotification(mockDeps, picoApp);
    expect(savedTxs).toHaveLength(0);

    await processNotification(mockDeps, sbiUpi);
    expect(savedTxs).toHaveLength(1);
    expect(savedTxs[0].merchant).toBe("Swiggy");
  });

  test("isDebug: false rejects com.android.shell test notifications", async () => {
    const shellPayload = {
      app: "Shell",
      packageName: "com.android.shell",
      text: "Paid ₹500 to Swiggy",
      postTime: 1700000000000,
      key: "key-shell",
    };

    await processNotification({ ...mockDeps, isDebug: false }, shellPayload);
    expect(savedTxs).toHaveLength(0);
  });

  test("grouped messages: two separate payments in one grouped notification produce two transactions", async () => {
    const groupedPayload = {
      app: "HDFC Bank",
      packageName: "com.hdfcbank.payzapp",
      groupedMessages: [
        { title: "HDFC Alert", text: "Txn of Rs 400 debited at Starbucks" },
        { title: "HDFC Alert", text: "Txn of Rs 800 debited at Zomato" },
      ],
      postTime: 1700000000000,
      key: "key-grouped",
    };

    await processNotification(mockDeps, groupedPayload);
    expect(savedTxs).toHaveLength(2);
    expect(savedTxs.map((t) => t.merchant)).toEqual(["Starbucks", "Zomato"]);
  });
});
