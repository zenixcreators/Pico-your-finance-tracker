import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { Category, Transaction } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ExportFormat, generateExportData, saveAndShareExport, saveExportToDevice } from "@/utils/exporterUtils";

type ExportModalProps = {
  visible: boolean;
  onClose: () => void;
  transactions: Transaction[];
  categories: Category[];
};

export function ExportModal({
  visible,
  onClose,
  transactions,
  categories,
}: ExportModalProps) {
  const insets = useSafeAreaInsets();
  const [format, setFormat] = useState<ExportFormat>("CSV");

  const exportData = useMemo(
    () => generateExportData(transactions, categories, format),
    [transactions, categories, format]
  );

  const handleSelectFormat = (selected: ExportFormat) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFormat(selected);
  };

  const handleSaveToDevice = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const saved = await saveExportToDevice(exportData.content, exportData.fileName, format);
    if (saved) {
      onClose();
    }
  };

  const handleExportAndShare = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveAndShareExport(exportData.content, exportData.fileName);
    onClose();
  };

  const bottomInset = Math.max(insets.bottom, 16);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          entering={FadeIn.duration(150)}
          exiting={FadeOut.duration(150)}
          style={StyleSheet.absoluteFill}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.duration(250).damping(30).mass(0.8).stiffness(150)}
          exiting={SlideOutDown.duration(150)}
          style={styles.sheetContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="cloud-download-outline" size={20} color={colors.primary} />
              </View>
              <Text style={styles.title}>Export history</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
            bounces={false}
          >
            {/* Format Segmented Selector */}
            <View style={styles.formatSegmentContainer}>
              <Pressable
                onPress={() => handleSelectFormat("CSV")}
                style={[
                  styles.segmentOption,
                  format === "CSV" && styles.segmentOptionSelected,
                ]}
              >
                <Ionicons
                  name="document-text"
                  size={16}
                  color={format === "CSV" ? colors.primary : colors.textPrimary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    format === "CSV" && styles.segmentTextSelected,
                  ]}
                >
                  .CSV File
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectFormat("TXT")}
                style={[
                  styles.segmentOption,
                  format === "TXT" && styles.segmentOptionSelected,
                ]}
              >
                <Ionicons
                  name="code-working"
                  size={16}
                  color={format === "TXT" ? colors.primary : colors.textPrimary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    format === "TXT" && styles.segmentTextSelected,
                  ]}
                >
                  .TXT File
                </Text>
              </Pressable>
            </View>

            {/* Export Summary Card */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Records</Text>
                <Text style={styles.summaryValue}>
                  {exportData.totalCount} {exportData.totalCount === 1 ? "entry" : "entries"}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Date Range</Text>
                <Text style={styles.summaryValue}>
                  {exportData.dateRange.earliest === exportData.dateRange.latest
                    ? exportData.dateRange.earliest
                    : `${exportData.dateRange.earliest} – ${exportData.dateRange.latest}`}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimated Size</Text>
                <Text style={styles.summaryValue}>
                  {exportData.fileSizeKB} ({format})
                </Text>
              </View>
            </View>

            {/* Live Content Preview */}
            <View style={styles.previewSection}>
              <Text style={styles.previewLabel}>File Preview</Text>
              <View style={styles.previewContainer}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                  style={styles.previewVerticalScroll}
                >
                  <ScrollView
                    horizontal
                    nestedScrollEnabled
                    showsHorizontalScrollIndicator={true}
                    contentContainerStyle={styles.previewHorizontalScroll}
                  >
                    <Text style={styles.previewCodeText}>
                      {exportData.preview}
                    </Text>
                  </ScrollView>
                </ScrollView>
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons Footer */}
          <View style={[styles.footer, { paddingBottom: bottomInset }]}>
            <View style={styles.footerActionRow}>
              <Pressable
                onPress={handleSaveToDevice}
                disabled={exportData.totalCount === 0}
                style={({ pressed }) => [
                  styles.actionBtnSecondary,
                  exportData.totalCount === 0 && styles.btnDisabled,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="download-outline" size={18} color={colors.primary} />
                <Text style={styles.actionBtnSecondaryText}>Save to device</Text>
              </Pressable>

              <Pressable
                onPress={handleExportAndShare}
                disabled={exportData.totalCount === 0}
                style={({ pressed }) => [
                  styles.actionBtnPrimary,
                  exportData.totalCount === 0 && styles.btnDisabled,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="share-outline" size={18} color={colors.white} />
                <Text style={styles.actionBtnPrimaryText}>Share</Text>
              </Pressable>
            </View>
          </View>

          {/* Solid White Base Extension past the bottom edge into navigation bar */}
          <View style={styles.bottomSolidExtension} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "flex-end",
  },
  sheetContent: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: spacing.lg,
    maxHeight: "85%",
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    position: "relative",
  },
  bottomSolidExtension: {
    position: "absolute",
    bottom: -100,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: colors.bgSurface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  formatSegmentContainer: {
    flexDirection: "row",
    backgroundColor: colors.bgElevated,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  segmentOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  segmentOptionSelected: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  segmentText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  segmentTextSelected: {
    fontFamily: fontFamily.bodyMedium,
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 8,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 2,
  },
  summaryLabel: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    opacity: 0.5,
  },
  previewSection: {
    gap: 4,
  },
  previewLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  previewContainer: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    height: 130,
  },
  previewVerticalScroll: {
    flex: 1,
  },
  previewHorizontalScroll: {
    paddingRight: 16,
  },
  previewCodeText: {
    fontFamily: fontFamily.mono,
    fontSize: 11,
    color: colors.textPrimary,
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  footerActionRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primaryContainer,
    paddingVertical: 13,
    borderRadius: radius.pill,
  },
  actionBtnSecondaryText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.pill,
  },
  actionBtnPrimaryText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.white,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
