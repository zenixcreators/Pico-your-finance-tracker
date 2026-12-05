import { ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";

import { GradientButton } from "@/components/ui/GradientButton";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { checkLockoutStatus, hasSecurePin, resetThrottling, verifyPin } from "@/utils/security";

type AppLockGateProps = {
  children: ReactNode;
};

function formatMSS(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getLockoutMessage(secs: number): string {
  return `Too many attempts. Try again in ${formatMSS(secs)}, or use fingerprint/face.`;
}

export function AppLockGate({ children }: AppLockGateProps) {
  const { loading, locked, settings, unlockApp } = useMoneyStore();
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(false);
  const [lockoutSecs, setLockoutSecs] = useState(0);
  const biometricPromptActive = useRef(false);
  const biometricPromptAttempted = useRef(false);

  useEffect(() => {
    hasSecurePin().then(setPinConfigured).catch(() => setPinConfigured(false));
  }, [locked, settings.lockEnabled]);

  useEffect(() => {
    const checkBiometrics = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const available = hasHardware && types.length > 0 && isEnrolled;
        setBiometricAvailable(available);

        if (settings.biometricEnabled && !available) {
          setMessage("Biometrics not set up or unavailable on this device.");
        }
      } catch (e) {
        setBiometricAvailable(false);
        if (settings.biometricEnabled) {
          setMessage("Biometrics not set up or unavailable on this device.");
        }
      }
    };
    checkBiometrics();
  }, [settings.biometricEnabled]);

  useEffect(() => {
    if (locked) {
      checkLockoutStatus().then((status) => {
        if (status.isLockedOut) {
          setLockoutSecs(status.remainingSeconds);
          setMessage(getLockoutMessage(status.remainingSeconds));
        }
      });
    }
  }, [locked]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (lockoutSecs > 0) {
      timer = setInterval(() => {
        setLockoutSecs((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setMessage("");
            return 0;
          }
          const next = prev - 1;
          setMessage(getLockoutMessage(next));
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [lockoutSecs]);

  useEffect(() => {
    if (!locked) {
      biometricPromptAttempted.current = false;
      biometricPromptActive.current = false;
    }
  }, [locked]);

  useEffect(() => {
    if (locked && settings.lockEnabled && settings.biometricEnabled && biometricAvailable) {
      if (biometricPromptAttempted.current) return;
      biometricPromptAttempted.current = true;
      const timer = setTimeout(() => {
        unlockWithBiometric();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [locked, settings.lockEnabled, settings.biometricEnabled, biometricAvailable]);

  const unlockWithPin = async () => {
    if (!pinConfigured) {
      setMessage("No Pico PIN is set. Use biometrics or create a PIN in Settings.");
      return;
    }

    const result = await verifyPin(pin);
    if (result.success) {
      setPin("");
      setMessage("");
      unlockApp();
      return;
    }

    if (result.isLockedOut) {
      setLockoutSecs(result.lockoutRemainingSeconds);
      setMessage(getLockoutMessage(result.lockoutRemainingSeconds));
      setPin("");
      return;
    }

    setMessage("Wrong PIN. Please try again.");
    setPin("");
  };

  const unlockWithBiometric = async () => {
    if (!biometricAvailable || biometricPromptActive.current) {
      setMessage("Biometrics not set up or unavailable on this device.");
      return;
    }

    try {
      biometricPromptActive.current = true;
      // On Android, disableDeviceFallback: true allows repeat biometric prompts without crashes
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Pico",
        cancelLabel: "Cancel",
        disableDeviceFallback: true,
        requireConfirmation: false,
      });

      if (result?.success) {
        await resetThrottling();
        setLockoutSecs(0);
        setPin("");
        setMessage("");
        unlockApp();
      } else if (result?.error && result.error !== "user_cancel") {
        setMessage("Biometric verification failed. Try PIN or tap below.");
      }
    } catch (e) {
      console.warn("Biometric failed", e);
      setMessage("Biometric prompt error. Enter PIN.");
    } finally {
      biometricPromptActive.current = false;
    }
  };

  if (loading || !settings.lockEnabled || !locked) {
    return <>{children}</>;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Ionicons color={colors.primary} name="lock-closed" size={24} />
        </View>
        <Text style={styles.title}>Pico Locked</Text>
        <Text style={styles.subtitle}>
          {pinConfigured && biometricAvailable && settings.biometricEnabled
            ? "Use biometrics or your Pico PIN to continue."
            : pinConfigured
              ? "Enter your Pico PIN to continue."
              : "Use biometrics to continue."}
        </Text>
        {pinConfigured ? (
          <>
            <TextInput
              accessibilityLabel="App lock PIN"
              keyboardType="number-pad"
              maxLength={8}
              onChangeText={setPin}
              placeholder="PIN"
              placeholderTextColor={colors.textDisabled}
              secureTextEntry
              style={styles.input}
              value={pin}
              editable={lockoutSecs === 0}
            />
            <GradientButton
              accessibilityLabel="Unlock app"
              disabled={pin.length === 0 || lockoutSecs > 0}
              label="Unlock with PIN"
              onPress={unlockWithPin}
            />
          </>
        ) : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        {settings.biometricEnabled && biometricAvailable ? (
          <Pressable
            accessibilityLabel="Unlock with biometrics"
            accessibilityRole="button"
            onPress={unlockWithBiometric}
            style={({ pressed }) => [styles.biometric, pressed && styles.pressed]}
          >
            <Ionicons color={colors.primary} name="finger-print" size={18} />
            <Text style={styles.biometricText}>Use biometrics</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: "center",
    backgroundColor: colors.bgBase,
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
  },
  card: {
    alignItems: "stretch",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.xl,
    width: "100%",
  },
  icon: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.full,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: "500",
    textAlign: "center",
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 14,
    textAlign: "center",
  },
  input: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 18,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    textAlign: "center",
  },
  message: {
    color: colors.negative,
    fontFamily: fontFamily.body,
    fontSize: 13,
    textAlign: "center",
  },
  biometric: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  pressed: {
    opacity: 0.76,
  },
  biometricText: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
  },
});
