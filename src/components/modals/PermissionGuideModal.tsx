import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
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

          {/* Core Disclosure Text */}
          <Text style={styles.desc}>
            Pico reads the text of notifications from your banking and payment apps to log expenses for you. This happens only on your phone. The text is never uploaded or shared. Chat and social apps are ignored. You can turn this off any time in Android settings.
          </Text>

          {/* Privacy Badge */}
          <View style={styles.privacyBadge}>
            <Ionicons name="shield-checkmark" size={12} color={colors.positive} />
            <Text style={styles.privacyBadgeText}>100% private on your phone</Text>
          </View>

          {/* Privacy Policy Link */}
          <Pressable
            onPress={() => Linking.openURL("https://zenixcreators.github.io/pico-legal")}
            style={styles.legalLinkBtn}
          >
            <Text style={styles.legalLinkText}>Read Privacy Policy & Terms</Text>
            <Ionicons name="open-outline" size={11} color={colors.primary} />
          </Pressable>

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
              <Text style={styles.enableText}>Agree and continue</Text>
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
    paddingHorizontal: spacing.lg,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 320,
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
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: spacing.xxs,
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
  legalLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    paddingVertical: 2,
  },
  legalLinkText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.primary,
    textDecorationLine: "underline",
  },
  btnRow: {
    flexDirection: "row",
    gap: spacing.xs,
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
    fontSize: 12,
    color: colors.textSecondary,
  },
  enableBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  enableText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.white,
    textAlign: "center",
  },
});
