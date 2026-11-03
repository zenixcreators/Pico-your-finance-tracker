import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type PermissionGuideModalProps = {
  visible: boolean;
  onClose: () => void;
  onGrantPermission: () => void;
};

export function PermissionGuideModal({
  visible,
  onClose,
  onGrantPermission,
}: PermissionGuideModalProps) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.dialogCard}>
          {/* Top Icon Circle */}
          <View style={styles.iconCircle}>
            <Ionicons name="notifications-outline" size={22} color={colors.primary} />
          </View>

          {/* Heading */}
          <Text style={styles.title}>Auto-log expenses?</Text>

          {/* Core Value Prop */}
          <Text style={styles.desc}>
            Detect UPI & bank payments automatically as you spend.
          </Text>

          {/* Privacy Badge */}
          <View style={styles.privacyBadge}>
            <Ionicons name="shield-checkmark" size={12} color={colors.positive} />
            <Text style={styles.privacyBadgeText}>100% private on your phone</Text>
          </View>

          {/* Action Row */}
          <View style={styles.btnRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Not now</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onGrantPermission();
                onClose();
              }}
              style={styles.enableBtn}
            >
              <Text style={styles.enableText}>Enable</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 300,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.xs,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
    textAlign: "center",
  },
  desc: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: spacing.xs,
  },
  privacyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: withOpacity(colors.positive, 0.1),
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  privacyBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.positive,
  },
  btnRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cancelText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  enableBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  enableText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.white,
  },
});
