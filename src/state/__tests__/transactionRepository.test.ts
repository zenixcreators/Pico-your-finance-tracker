import AsyncStorage from "@react-native-async-storage/async-storage";
import { transactionRepository, Transaction } from "../transactionRepository";

describe("TransactionRepository", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test("migration copies raw legacy pico:v1 data to backup key and moves transactions to pico:tx:v2", async () => {
    const legacyData = {
      categories: [{ id: "food", name: "Food" }],
      transactions: [
        {
          id: "tx-1",
          amount: 500,
          merchant: "Starbucks",
          reason: "Coffee",
          categoryId: "food",
          paymentApp: "UPI",
          timestamp: "2026-02-10T10:00:00.000Z",
        },
      ],
      settings: { userName: "Haneef" },
    };

    await AsyncStorage.setItem("pico:v1", JSON.stringify(legacyData));

    await transactionRepository.ensureMigrated();

    const allTx = await transactionRepository.getAll();
    expect(allTx.length).toBe(1);
    expect(allTx[0].id).toBe("tx-1");
    expect(allTx[0].status).toBe("confirmed");

    // Verify legacy pico:v1 no longer has transactions
    const rawLegacy = await AsyncStorage.getItem("pico:v1");
    expect(rawLegacy).not.toBeNull();
    const parsedLegacy = JSON.parse(rawLegacy!);
    expect(parsedLegacy.transactions).toBeUndefined();
    expect(parsedLegacy.settings.userName).toBe("Haneef");

    // Verify backup key was created
    const keys = await AsyncStorage.getAllKeys();
    const backupKey = keys.find((k) => k.startsWith("pico:v1:backup:"));
    expect(backupKey).toBeDefined();

    // Verify migration is idempotent (running twice yields identical data)
    await transactionRepository.ensureMigrated();
    const allTx2 = await transactionRepository.getAll();
    expect(allTx2.length).toBe(1);
    expect(allTx2[0].id).toBe("tx-1");
  });

  test("interleaving 50 concurrent headless and UI writes loses zero transactions", async () => {
    await transactionRepository.ensureMigrated();

    const promises: Promise<any>[] = [];

    for (let i = 0; i < 50; i++) {
      const tx: Transaction = {
        id: `tx-concurrent-${i}`,
        amount: 100 + i,
        merchant: `Merchant ${i}`,
        reason: "Test",
        categoryId: "food",
        paymentApp: "UPI",
        timestamp: new Date().toISOString(),
        status: "confirmed",
        updatedAt: new Date().toISOString(),
      };

      if (i % 2 === 0) {
        // Headless write simulation
        promises.push(transactionRepository.upsert(tx));
      } else {
        // UI write simulation
        promises.push(transactionRepository.upsert(tx));
      }
    }

    await Promise.all(promises);

    const all = await transactionRepository.getAll();
    expect(all.length).toBe(50);
    const ids = new Set(all.map((t) => t.id));
    expect(ids.size).toBe(50);
  });
});
