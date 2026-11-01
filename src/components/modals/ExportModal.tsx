import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { Category, Transaction } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ExportFormat, generateExportData, saveAndShareExport } from "@/utils/exporterUtils";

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
  const [format, setFormat] = useState<ExportFormat>("CSV");

  const exportData = useMemo(
    () => generateExportData(transactions, categories, format),
    [transactions, categories, format]
  );

  const handleSelectFormat = (selected: ExportFormat) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFormat(selected);
  };

  const handleExportAndShare = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveAndShareExport(exportData.content, exportData.fileName);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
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
                  name="document-text-outline"
                  size={16}
                  color={format === "CSV" ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    format === "CSV" && styles.segmentTextSelected,
                  ]}
                >
                  CSV Format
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
                  name="code-working-outline"
                  size={16}
                  color={format === "TXT" ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    format === "TXT" && styles.segmentTextSelected,
                  ]}
                >
                  Text Log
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
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalScroll}
                >
                  <Text style={styles.previewCodeText} numberOfLines={10}>
                    {exportData.preview}
                  </Text>
                </ScrollView>
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.footer}>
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
              <Text style={styles.actionBtnPrimaryText}>Export & Share</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "flex-end",
  },
  sheetContent: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: spacing.lg,
    maxHeight: "85%",
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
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
    paddingVertical: spacing.md,
    gap: spacing.md,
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
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  segmentOptionSelected: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  segmentText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  segmentTextSelected: {
    fontFamily: fontFamily.bodyMedium,
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
    gap: 6,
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
    maxHeight: 140,
  },
  horizontalScroll: {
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
    paddingBottom: spacing.xl,
    backgroundColor: colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  actionBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.pill,
  },
  actionBtnPrimaryText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.white,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
