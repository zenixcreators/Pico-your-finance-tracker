import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          {/* Top Bar */}
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.title}>Automatic Expense Detection</Text>
              <Text style={styles.subtitle}>Privacy-First & 100% On-Device Processing</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Why MoneyOS Needs This Permission */}
            <Text style={styles.sectionHeading}>WHY MONEYOS ASKS FOR THIS PERMISSION</Text>

            <View style={styles.trustCard}>
              <View style={styles.trustRow}>
                <View style={[styles.trustIconWrapper, { backgroundColor: withOpacity(colors.positive, 0.12) }]}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.positive} />
                </View>
                <View style={styles.trustTextWrapper}>
                  <Text style={styles.trustTitle}>100% On-Device Privacy</Text>
                  <Text style={styles.trustDesc}>
                    Your financial alerts and bank details NEVER leave your phone or get uploaded to any servers. All processing happens locally on your device.
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.trustRow}>
                <View style={[styles.trustIconWrapper, { backgroundColor: withOpacity(colors.primary, 0.12) }]}>
                  <Ionicons name="card-outline" size={18} color={colors.primary} />
                </View>
                <View style={styles.trustTextWrapper}>
                  <Text style={styles.trustTitle}>Verified Payment Apps Only</Text>
                  <Text style={styles.trustDesc}>
                    MoneyOS only inspects payment receipts from verified banking and UPI apps (e.g. PhonePe, Google Pay, Paytm, HDFC, SBI, ICICI).
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.trustRow}>
                <View style={[styles.trustIconWrapper, { backgroundColor: withOpacity(colors.warning, 0.12) }]}>
                  <Ionicons name="chatbox-ellipses-outline" size={18} color={colors.warning} />
                </View>
                <View style={styles.trustTextWrapper}>
                  <Text style={styles.trustTitle}>Personal Chats Ignored</Text>
                  <Text style={styles.trustDesc}>
                    Your personal messages, WhatsApp chats, and private SMS are strictly filtered out and never read.
                  </Text>
                </View>
              </View>
            </View>

            {/* Android Restricted Settings Guide */}
            <Text style={styles.sectionHeading}>ANDROID RESTRICTED SETTINGS GUIDE</Text>
            <Text style={styles.guideSub}>
              If Android turns the switch OFF immediately in settings, follow these steps:
            </Text>

            <View style={styles.stepsContainer}>
              <View style={styles.stepRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>1</Text>
                </View>
                <Text style={styles.stepText}>
                  Go to <Text style={styles.boldText}>Settings</Text> → <Text style={styles.boldText}>Apps</Text> → <Text style={styles.boldText}>Pico (MoneyOS)</Text>
                </Text>
              </View>

              <View style={styles.stepRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>2</Text>
                </View>
                <Text style={styles.stepText}>
                  Tap the <Text style={styles.boldText}>3 dots (⋮)</Text> at the top right corner
                </Text>
              </View>

              <View style={styles.stepRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>3</Text>
                </View>
                <Text style={styles.stepText}>
                  Tap <Text style={styles.boldText}>'Allow restricted settings'</Text>
                </Text>
              </View>

              <View style={styles.stepRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>4</Text>
                </View>
                <Text style={styles.stepText}>
                  Return and toggle <Text style={styles.boldText}>Notification Access ON</Text>
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <Pressable onPress={onClose} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Not Now</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onGrantPermission();
                onClose();
              }}
              style={styles.primaryBtn}
            >
              <Ionicons name="shield-outline" size={18} color={colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.primaryBtnText}>Grant Access</Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    maxHeight: "88%",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextContainer: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 17,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingVertical: spacing.md,
  },
  sectionHeading: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  trustCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  trustRow: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "flex-start",
  },
  trustIconWrapper: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  trustTextWrapper: {
    flex: 1,
    gap: 2,
  },
  trustTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  trustDesc: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    opacity: 0.6,
  },
  guideSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  stepsContainer: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumber: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.primary,
  },
  stepText: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textPrimary,
  },
  boldText: {
    fontFamily: fontFamily.bodyMedium,
    color: colors.textPrimary,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  secondaryBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  primaryBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.white,
  },
});
