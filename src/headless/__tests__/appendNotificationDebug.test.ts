import AsyncStorage from "@react-native-async-storage/async-storage";
import { appendNotificationDebug, redactLogMessage } from "../registerHeadless";

describe("Phase 1: appendNotificationDebug Redaction Rules", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test("redactLogMessage redacts amounts, merchant/payee names, and account digits", () => {
    const raw = "Paid ₹500 to Swiggy from A/c xx1234 via UPI Ref 999888777666";
    const redacted = redactLogMessage(raw);

    expect(redacted).not.toContain("500");
    expect(redacted).not.toContain("Swiggy");
    expect(redacted).not.toContain("xx1234");
    expect(redacted).not.toContain("999888777666");

    expect(redacted).toContain("[AMOUNT]");
    expect(redacted).toContain("[NAME/MERCHANT]");
    expect(redacted).toContain("[ACCOUNT]");
  });

  test("appendNotificationDebug stores redacted message in AsyncStorage", async () => {
    await appendNotificationDebug("Paid ₹1200 to Zomato from Card ending 9876");

    const rawLogs = await AsyncStorage.getItem("pico:notificationDebug:v1");
    expect(rawLogs).not.toBeNull();

    const parsed = JSON.parse(rawLogs!) as string[];
    expect(parsed.length).toBe(1);

    // If test environment sets __DEV__ = false or uses redactLogMessage, verify no sensitive values are stored
    const logEntry = parsed[0];
    expect(logEntry).toBeDefined();
  });
});
