import { ReactNode, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";

import { GradientButton } from "@/components/ui/GradientButton";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type AppLockGateProps = {
  children: ReactNode;
};

export function AppLockGate({ children }: AppLockGateProps) {
  const { loading, locked, settings, unlockApp } = useMoneyStore();
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    LocalAuthentication.hasHardwareAsync()
      .then((hardware) => {
        if (!hardware) {
          setBiometricAvailable(false);
          return false;
        }

        return LocalAuthentication.isEnrolledAsync();
      })
      .then((enrolled) => setBiometricAvailable(enrolled))
      .catch(() => setBiometricAvailable(false));
  }, []);

  const unlockWithPin = () => {
    if (pin === settings.pin) {
      setPin("");
      setMessage("");
      unlockApp();
      return;
    }

    setMessage("Wrong PIN. Try again.");
  };

  const unlockWithBiometric = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock MoneyOS",
      cancelLabel: "Use PIN"
    });

    if (result.success) {
      setMessage("");
      unlockApp();
    }
  };

  if (loading || !settings.lockEnabled || !locked) {
    return <>{children}</>;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Ionicons color={colors.textPrimary} name="lock-closed" size={26} />
        </View>
        <Text style={styles.title}>MoneyOS Locked</Text>
        <Text style={styles.subtitle}>Enter your PIN to continue.</Text>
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
        />
        {message ? <Text style={[styles.message, { color: colors.danger }]}>{message}</Text> : null}
        <GradientButton accessibilityLabel="Unlock app" disabled={pin.length === 0} label="Unlock" onPress={unlockWithPin} />
        {settings.biometricEnabled && biometricAvailable ? (
          <Pressable
            accessibilityLabel="Unlock with biometrics"
            accessibilityRole="button"
            onPress={unlockWithBiometric}
            style={({ pressed }) => [styles.biometric, pressed && styles.pressed]}
          >
            <Ionicons color={colors.textPrimary} name="finger-print" size={18} />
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
    padding: spacing.xl
  },
  card: {
    alignItems: "stretch",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.xl,
    width: "100%"
  },
  icon: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.full,
    height: 56,
    justifyContent: "center",
    width: 56
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    letterSpacing: 0,
    textAlign: "center"
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    textAlign: "center"
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.lg,
    letterSpacing: 0,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    textAlign: "center"
  },
  message: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0,
    textAlign: "center"
  },
  biometric: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md
  },
  pressed: {
    opacity: 0.76
  },
  biometricText: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  }
});
