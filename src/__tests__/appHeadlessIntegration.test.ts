import AsyncStorage from "@react-native-async-storage/async-storage";
import { headlessNotificationHandler } from "@/headless/registerHeadless";
import { transactionRepository } from "@/state/transactionRepository";

jest.mock("@/widgets/pushWidgetPayload", () => ({
  pushWidgetPayload: jest.fn(async () => {}),
}));

jest.mock("@/services/notificationManager", () => ({
  postPendingPaymentNotification: jest.fn(async () => {}),
  updateSummaryNotification: jest.fn(async () => {}),
}));

describe("Phase 2: App & Headless Handler Integration Guard", () => {
  beforeAll(async () => {
    await AsyncStorage.setItem("pico:tx:v2:migrated", "true");
    await AsyncStorage.setItem("pico:backupScrub:v1", "true");
    await transactionRepository.ensureMigrated();
  });

  test(
    "App.tsx delegates capture processing to registerHeadless and processNotification",
    async () => {
      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Paid",
        text: "Paid ₹600 to Zomato via PhonePe UPI Ref 888777666555",
        postTime: 1700000000000,
        key: "key-integration-1",
      };

      const result = await headlessNotificationHandler(payload);
      expect(result).toBeDefined();

      const all = await transactionRepository.getAll();
      const match = all.find((t) => t.merchant === "Zomato" && t.amount === 600);
      expect(match).toBeDefined();
    },
    20000
  );

  test(
    "Guard: ignores com.pico.app self notification in headless handler",
    async () => {
      const payload = {
        app: "Pico",
        packageName: "com.pico.app",
        title: "Saved",
        text: "Saved ₹600 to Zomato",
        postTime: 1700000000000,
        key: "key-integration-2",
      };

      const result = await headlessNotificationHandler(payload);
      expect(result).toBeNull();
    },
    20000
  );
});
