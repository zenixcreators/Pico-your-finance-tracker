import { useState, useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { setSecurePin } from "@/utils/security";

type SetPinModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export function SetPinModal({ visible, onClose, onSuccess }: SetPinModalProps) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [focusedInput, setFocusedInput] = useState<"pin" | "confirm" | null>(null);

  useEffect(() => {
    if (visible) {
      setPin("");
      setConfirmPin("");
      setError("");
      setSaving(false);
      setFocusedInput(null);
    }
  }, [visible]);

  const handleSave = async () => {
    if (pin.length < 4) {
      setError("PIN must be at least 4 digits (e.g. 1234).");
      return;
    }
    if (confirmPin.length === 0) {
      setError("Please re-enter your PIN in the Confirm PIN field.");
      return;
    }
    if (pin !== confirmPin) {
      setError("PINs do not match. Please re-enter confirm PIN.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      await setSecurePin(pin);
      onSuccess();
      onClose();
    } catch (e) {
      setError("Failed to save PIN. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handlePinChange = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, "").slice(0, 8);
    setPin(cleaned);
    setError("");
    if (confirmPin && cleaned && confirmPin.length >= cleaned.length && confirmPin !== cleaned) {
      setError("PINs do not match.");
    }
  };

  const handleConfirmPinChange = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, "").slice(0, 8);
    setConfirmPin(cleaned);
    setError("");
    if (pin && cleaned && cleaned.length >= pin.length && cleaned !== pin) {
      setError("PINs do not match.");
    }
  };

  const isButtonDisabled = saving;

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="key-outline" size={24} color={colors.primary} />
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.titleGroup}>
            <Text style={styles.title}>Create App Lock PIN</Text>
            <Text style={styles.subtitle}>Enter a 4 to 8 digit passcode to secure Pico.</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>New PIN</Text>
            <TextInput
              keyboardType="number-pad"
              maxLength={8}
              secureTextEntry
              value={pin}
              onFocus={() => setFocusedInput("pin")}
              onBlur={() => setFocusedInput(null)}
              onChangeText={handlePinChange}
              placeholder="••••"
              placeholderTextColor={colors.textDisabled}
              style={[
                styles.input,
                focusedInput === "pin" && styles.inputFocused,
                Boolean(error) && styles.inputError,
              ]}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Confirm PIN</Text>
            <TextInput
              keyboardType="number-pad"
              maxLength={8}
              secureTextEntry
              value={confirmPin}
              onFocus={() => setFocusedInput("confirm")}
              onBlur={() => setFocusedInput(null)}
              onChangeText={handleConfirmPinChange}
              placeholder="••••"
              placeholderTextColor={colors.textDisabled}
              style={[
                styles.input,
                focusedInput === "confirm" && styles.inputFocused,
                Boolean(error) && styles.inputError,
              ]}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.btnWrapper}>
            <PrimaryButton
              label={saving ? "Saving..." : "Set PIN"}
              onPress={handleSave}
              disabled={isButtonDisabled}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.48)", // Material 3 standard modal scrim
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"], // 28px Material 3 dialog radius
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    padding: spacing.xl,
    width: "100%",
    maxWidth: 380,
    gap: spacing.md,
    // Material 3 elevation shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer, // #E8F0FE
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bgBase,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.72,
  },
  titleGroup: {
    gap: 4,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  input: {
    backgroundColor: colors.bgBase,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md, // 16px radius
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 20,
    height: 52,
    paddingHorizontal: spacing.md,
    textAlign: "center",
    letterSpacing: 6,
  },
  inputFocused: {
    borderColor: colors.primary, // Google Blue active focus ring (#1A73E8)
    borderWidth: 2,
    backgroundColor: colors.bgSurface,
  },
  inputError: {
    borderColor: colors.negative,
    borderWidth: 1.5,
  },
  errorText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.negative,
    textAlign: "center",
  },
  btnWrapper: {
    marginTop: spacing.xs,
  },
});
