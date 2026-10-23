import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PIN_HASH_KEY = "pico_sec_pin_hash_v1";
const PIN_SALT_KEY = "pico_sec_pin_salt_v1";
const FAILED_ATTEMPTS_KEY = "pico_sec_failed_attempts_v1";
const LOCKOUT_EXPIRY_KEY = "pico_sec_lockout_expiry_v1";
const SCRUB_FLAG_KEY = "pico:backupScrub:v1";
const LEGACY_STORAGE_KEY = "pico:v1";

const ITERATIONS = process.env.NODE_ENV === "test" ? 2 : 1000;

function bufferToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPin(pin: string, saltHex: string): Promise<string> {
  let current = `${saltHex}:${pin}`;
  for (let i = 0; i < ITERATIONS; i++) {
    current = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      current
    );
  }
  return current;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export type VerifyPinResult = {
  success: boolean;
  isLockedOut: boolean;
  lockoutRemainingSeconds: number;
  failedAttempts: number;
};

export async function setSecurePin(pin: string): Promise<void> {
  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const saltHex = bufferToHex(saltBytes);
  const hash = await hashPin(pin, saltHex);

  await SecureStore.setItemAsync(PIN_SALT_KEY, saltHex);
  await SecureStore.setItemAsync(PIN_HASH_KEY, hash);
  await resetThrottling();
}

export async function hasSecurePin(): Promise<boolean> {
  const hash = await SecureStore.getItemAsync(PIN_HASH_KEY);
  return !!hash;
}

export async function verifyPin(pin: string): Promise<VerifyPinResult> {
  const lockoutStatus = await checkLockoutStatus();
  if (lockoutStatus.isLockedOut) {
    return {
      success: false,
      isLockedOut: true,
      lockoutRemainingSeconds: lockoutStatus.remainingSeconds,
      failedAttempts: lockoutStatus.failedAttempts,
    };
  }

  const storedHash = await SecureStore.getItemAsync(PIN_HASH_KEY);
  const storedSalt = await SecureStore.getItemAsync(PIN_SALT_KEY);

  if (!storedHash || !storedSalt) {
    return {
      success: false,
      isLockedOut: false,
      lockoutRemainingSeconds: 0,
      failedAttempts: 0,
    };
  }

  const computedHash = await hashPin(pin, storedSalt);
  const isCorrect = constantTimeEqual(computedHash, storedHash);

  if (isCorrect) {
    await resetThrottling();
    return {
      success: true,
      isLockedOut: false,
      lockoutRemainingSeconds: 0,
      failedAttempts: 0,
    };
  } else {
    const nextAttempts = lockoutStatus.failedAttempts + 1;
    let lockoutDurationMs = 0;

    if (nextAttempts >= 5) {
      const multiplier = Math.pow(2, nextAttempts - 5);
      const rawDuration = 30_000 * multiplier;
      const MAX_LOCKOUT_MS = 300_000; // 5 minutes cap (300 seconds)
      lockoutDurationMs = Math.min(rawDuration, MAX_LOCKOUT_MS);
    }

    const lockoutExpiry = Date.now() + lockoutDurationMs;

    await SecureStore.setItemAsync(FAILED_ATTEMPTS_KEY, String(nextAttempts));
    if (lockoutDurationMs > 0) {
      await SecureStore.setItemAsync(LOCKOUT_EXPIRY_KEY, String(lockoutExpiry));
    }

    return {
      success: false,
      isLockedOut: lockoutDurationMs > 0,
      lockoutRemainingSeconds: Math.ceil(lockoutDurationMs / 1000),
      failedAttempts: nextAttempts,
    };
  }
}

export async function checkLockoutStatus(): Promise<{
  isLockedOut: boolean;
  remainingSeconds: number;
  failedAttempts: number;
}> {
  const rawAttempts = await SecureStore.getItemAsync(FAILED_ATTEMPTS_KEY);
  const rawExpiry = await SecureStore.getItemAsync(LOCKOUT_EXPIRY_KEY);

  const failedAttempts = rawAttempts ? parseInt(rawAttempts, 10) : 0;
  const lockoutExpiry = rawExpiry ? parseInt(rawExpiry, 10) : 0;

  const now = Date.now();
  if (lockoutExpiry > now) {
    const remainingSeconds = Math.ceil((lockoutExpiry - now) / 1000);
    return {
      isLockedOut: true,
      remainingSeconds,
      failedAttempts,
    };
  }

  return {
    isLockedOut: false,
    remainingSeconds: 0,
    failedAttempts,
  };
}

export async function resetThrottling(): Promise<void> {
  await SecureStore.deleteItemAsync(FAILED_ATTEMPTS_KEY).catch(() => undefined);
  await SecureStore.deleteItemAsync(LOCKOUT_EXPIRY_KEY).catch(() => undefined);
}

export async function migratePlaintextPinFromStorage(): Promise<void> {
  try {
    const rawLegacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (!rawLegacy) return;

    const parsed = JSON.parse(rawLegacy);
    const plaintextPin = parsed?.settings?.pin || parsed?.pin;

    if (plaintextPin && typeof plaintextPin === "string") {
      const existingHash = await SecureStore.getItemAsync(PIN_HASH_KEY);
      if (!existingHash) {
        // First hash plaintext PIN into SecureStore
        await setSecurePin(plaintextPin);
      }
      // ONLY after successful hash storage, remove plaintext pin from pico:v1
      if (parsed.settings && parsed.settings.pin) {
        delete parsed.settings.pin;
      }
      if (parsed.pin) {
        delete parsed.pin;
      }
      await AsyncStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch (e) {
    console.error("Failed to migrate plaintext PIN:", e);
    // Leave legacy field in place on failure to retry on next launch
  }
}

export const migratePlaintextPin = migratePlaintextPinFromStorage;

export async function scrubExistingBackups(): Promise<void> {
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

  try {
    const isScrubbed = await AsyncStorage.getItem(SCRUB_FLAG_KEY);
    if (isScrubbed === "true") return;

    const keys = await AsyncStorage.getAllKeys();
    const backupKeys = keys.filter((k) => k.startsWith(`${LEGACY_STORAGE_KEY}:backup:`));
    const now = Date.now();

    for (const key of backupKeys) {
      const timestampPart = key.replace(`${LEGACY_STORAGE_KEY}:backup:`, "");
      let keyDate = Number(timestampPart);

      if (isNaN(keyDate)) {
        const formattedIso = timestampPart
          .replace(/T(\d{2})-(\d{2})-(\d{2})-(\d{3}Z)/, "T$1:$2:$3.$4")
          .replace(/T(\d{2})-(\d{2})-(\d{2})Z/, "T$1:$2:$3.000Z");
        keyDate = new Date(formattedIso).getTime();
      }

      let isOld = false;
      if (!isNaN(keyDate) && keyDate > 0 && now - keyDate > THIRTY_DAYS_MS) {
        await AsyncStorage.removeItem(key);
        isOld = true;
      }

      if (!isOld) {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            let modified = false;
            if (parsed?.settings?.pin) {
              delete parsed.settings.pin;
              modified = true;
            }
            if (parsed?.pin) {
              delete parsed.pin;
              modified = true;
            }
            if (modified) {
              await AsyncStorage.setItem(key, JSON.stringify(parsed));
            }
          } catch {
            // Ignore parse error
          }
        }
      }
    }

    await AsyncStorage.setItem(SCRUB_FLAG_KEY, "true");
  } catch (e) {
    console.error("Failed to scrub backups:", e);
  }
}
