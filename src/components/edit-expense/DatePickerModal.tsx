import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type DatePickerModalProps = {
  visible: boolean;
  initialDate: Date;
  onClose: () => void;
  onSelectDate: (date: Date) => void;
};

export function DatePickerModal({
  visible,
  initialDate,
  onClose,
  onSelectDate,
}: DatePickerModalProps) {
  const [selectedDateOption, setSelectedDateOption] = useState<"today" | "yesterday" | "custom">("today");

  if (!visible) return null;

  const handleApply = (option: "today" | "yesterday") => {
    const d = new Date();
    if (option === "yesterday") {
      d.setDate(d.getDate() - 1);
    }
    // Keep original hours/minutes from initialDate
    d.setHours(initialDate.getHours(), initialDate.getMinutes(), initialDate.getSeconds());
    onSelectDate(d);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <Text style={styles.title}>Select Date</Text>

          <View style={styles.optionsGroup}>
            <Pressable
              onPress={() => handleApply("today")}
              style={({ pressed }) => [styles.optionBtn, pressed && styles.pressed]}
            >
              <Ionicons name="today-outline" size={20} color={colors.primary} />
              <Text style={styles.optionText}>Today ({new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })})</Text>
            </Pressable>

            <Pressable
              onPress={() => handleApply("yesterday")}
              style={({ pressed }) => [styles.optionBtn, pressed && styles.pressed]}
            >
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={styles.optionText}>
                Yesterday ({new Date(Date.now() - 86400000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})
              </Text>
            </Pressable>
          </View>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: colors.bgSurface,
    borderRadius: 28,
    padding: 24,
    gap: 16,
    elevation: 8,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  optionsGroup: {
    gap: 10,
  },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
    padding: 14,
  },
  optionText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  cancelBtn: {
    alignSelf: "flex-end",
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.88,
  },
});
