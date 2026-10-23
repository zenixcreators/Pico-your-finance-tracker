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

describe("Phase 1: Process Notification Integration Engine", () => {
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
    isDebug: true,
  };

  beforeEach(() => {
    savedTxs = [];
    jest.clearAllMocks();
  });

  test("two identical deliveries concurrently -> exactly one transaction ingested (idempotency)", async () => {
    const payload = {
      app: "PhonePe",
      packageName: "com.phonepe.app",
      title: "Payment Sent",
      text: "Paid ₹500 to Swiggy via PhonePe UPI Ref 123456789012",
      postTime: 1700000000000,
      key: "noti-1",
    };

    await Promise.all([
      processNotification(mockDeps, payload),
      processNotification(mockDeps, payload),
    ]);

    expect(savedTxs).toHaveLength(1);
    expect(savedTxs[0].amount).toBe(500);
    expect(savedTxs[0].merchant).toBe("Swiggy");
  });

  test("WhatsApp chat 'I paid ₹500' -> no transaction created (source gating)", async () => {
    const payload = {
      app: "WhatsApp",
      packageName: "com.whatsapp",
      title: "Ravi",
      text: "I paid ₹500 to Swiggy",
      postTime: 1700000000000,
      key: "noti-2",
    };

    await processNotification(mockDeps, payload);
    expect(savedTxs).toHaveLength(0);
  });

  test("notification from MoneyOS's own package -> ignored to prevent self-loop", async () => {
    const payload = {
      app: "Pico",
      packageName: "com.pico.app",
      title: "Payment Saved",
      text: "Saved ₹500 to Swiggy",
      postTime: 1700000000000,
      key: "noti-3",
    };

    await processNotification(mockDeps, payload);
    expect(savedTxs).toHaveLength(0);
  });

  test("clean debit notification with uncategorized merchant -> routes to pending", async () => {
    const payload = {
      app: "SBI Banking",
      packageName: "com.sbi.upi",
      title: "UPI Debit",
      text: "Txn of Rs 300 debited at Unknown Shop",
      postTime: 1700000000000,
      key: "noti-4",
    };

    await processNotification(mockDeps, payload);
    expect(savedTxs).toHaveLength(1);
    expect(savedTxs[0].status).toBe("pending");
    expect(savedTxs[0].categoryId).toBe("uncategorized");
  });
});
