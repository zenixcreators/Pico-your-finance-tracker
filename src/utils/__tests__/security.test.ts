import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  setSecurePin,
  verifyPin,
  hasSecurePin,
  resetThrottling,
  checkLockoutStatus,
  migratePlaintextPinFromStorage,
  scrubExistingBackups,
} from "../security";

describe("Security & PIN Management", () => {
  beforeEach(async () => {
    (SecureStore as any).__clearStore();
    await AsyncStorage.clear();
    jest.clearAllMocks();
    await resetThrottling();
  });

  test("setting secure PIN generates salt and stores hash", async () => {
    await setSecurePin("1234");
    expect(await hasSecurePin()).toBe(true);

    const result = await verifyPin("1234");
    expect(result.success).toBe(true);
  });

  test("wrong PIN is rejected and failed attempts increment", async () => {
    await setSecurePin("1234");

    const result = await verifyPin("9999");
    expect(result.success).toBe(false);
    expect(result.failedAttempts).toBe(1);
  });

  test("throttling engages after 5 wrong attempts", async () => {
    await setSecurePin("1234");

    for (let i = 0; i < 4; i++) {
      const res = await verifyPin("9999");
      expect(res.success).toBe(false);
      expect(res.isLockedOut).toBe(false);
    }

    const res5 = await verifyPin("9999");
    expect(res5.success).toBe(false);
    expect(res5.isLockedOut).toBe(true);
    expect(res5.lockoutRemainingSeconds).toBeGreaterThan(0);

    const res6 = await verifyPin("1234");
    expect(res6.success).toBe(false);
    expect(res6.isLockedOut).toBe(true);
  });

  test("lockout cap at 5 minutes (300 seconds)", async () => {
    await setSecurePin("1234");

    // Fail 10 consecutive PIN entries
    let lastRes;
    for (let i = 0; i < 10; i++) {
      lastRes = await verifyPin("9999");
    }

    expect(lastRes?.isLockedOut).toBe(true);
    // Lockout duration must never exceed 300 seconds (5 minutes)
    expect(lastRes?.lockoutRemainingSeconds).toBeLessThanOrEqual(300);
    expect(lastRes?.lockoutRemainingSeconds).toBeGreaterThan(0);
  });

  test("counter reset on biometric success", async () => {
    await setSecurePin("1234");

    // Fail 5 attempts to activate lockout
    for (let i = 0; i < 5; i++) {
      await verifyPin("9999");
    }

    const statusBefore = await checkLockoutStatus();
    expect(statusBefore.isLockedOut).toBe(true);
    expect(statusBefore.failedAttempts).toBe(5);

    // Simulate successful biometric unlock
    await resetThrottling();

    const statusAfter = await checkLockoutStatus();
    expect(statusAfter.isLockedOut).toBe(false);
    expect(statusAfter.failedAttempts).toBe(0);
    expect(statusAfter.remainingSeconds).toBe(0);
  });

  test("biometric success during lockout clears throttling and allows PIN unlock again", async () => {
    await setSecurePin("1234");

    // Fail 5 attempts to activate lockout
    for (let i = 0; i < 5; i++) {
      await verifyPin("9999");
    }

    // Locked out for PIN
    const lockedRes = await verifyPin("1234");
    expect(lockedRes.success).toBe(false);
    expect(lockedRes.isLockedOut).toBe(true);

    // Biometric unlock succeeds -> resets throttling
    await resetThrottling();

    // Subsequent PIN unlock succeeds
    const unlockRes = await verifyPin("1234");
    expect(unlockRes.success).toBe(true);
    expect(unlockRes.isLockedOut).toBe(false);
  });

  test("PIN migration order: legacy plaintext PIN is hashed into SecureStore before removing from pico:v1", async () => {
    const legacyState = {
      settings: { userName: "TestUser", pin: "1234" },
      categories: [],
    };
    await AsyncStorage.setItem("pico:v1", JSON.stringify(legacyState));

    await migratePlaintextPinFromStorage();

    // Verify PIN works securely
    expect(await hasSecurePin()).toBe(true);
    const verifyRes = await verifyPin("1234");
    expect(verifyRes.success).toBe(true);

    // Verify plaintext PIN is removed from pico:v1
    const updatedRaw = await AsyncStorage.getItem("pico:v1");
    expect(updatedRaw).not.toBeNull();
    const updatedParsed = JSON.parse(updatedRaw!);
    expect(updatedParsed.settings.pin).toBeUndefined();
    expect(updatedParsed.settings.userName).toBe("TestUser");
  });

  test("backupScrub: strips plaintext PIN from backup keys and removes >30 day old backups", async () => {
    const recentBackupKey = `pico:v1:backup:${Date.now()}`;
    const oldBackupKey = `pico:v1:backup:${Date.now() - 35 * 24 * 60 * 60 * 1000}`;

    const backupContentWithPin = {
      settings: { pin: "9999", userName: "OldUser" },
      pin: "9999",
      transactions: [],
    };

    await AsyncStorage.setItem(recentBackupKey, JSON.stringify(backupContentWithPin));
    await AsyncStorage.setItem(oldBackupKey, JSON.stringify(backupContentWithPin));

    await scrubExistingBackups();

    // Old backup key should be removed
    const oldBackup = await AsyncStorage.getItem(oldBackupKey);
    expect(oldBackup).toBeNull();

    // Recent backup key should exist but without plaintext PIN
    const recentBackup = await AsyncStorage.getItem(recentBackupKey);
    expect(recentBackup).not.toBeNull();
    const parsedRecent = JSON.parse(recentBackup!);
    expect(parsedRecent.settings.pin).toBeUndefined();
    expect(parsedRecent.pin).toBeUndefined();
    expect(parsedRecent.settings.userName).toBe("OldUser");

    // Flag should be set
    const flag = await AsyncStorage.getItem("pico:backupScrub:v1");
    expect(flag).toBe("true");
  });
});
