import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { SpendingTrend } from "@/components/charts/SpendingTrend";
import { AIInsightCard } from "@/components/ui/AIInsightCard";
import { AmountText } from "@/components/ui/AmountText";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

export function AnalysisScreen() {
  const {
    aiInsight,
    categoryBreakdown,
    loading,
    monthLabel,
    nextMonth,
    previousMonth,
    totalSpent,
    settings,
    transactions
  } = useMoneyStore();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const displayedCategories = selectedCategoryId
    ? categoryBreakdown.filter(c => c.id === selectedCategoryId)
    : categoryBreakdown;

  const savings = settings.monthlySalary - totalSpent;
  const savingsPercentage = settings.monthlySalary > 0
    ? Math.max(0, Math.round((savings / settings.monthlySalary) * 100))
    : 0;
  const spentPercentage = settings.monthlySalary > 0
    ? Math.min(100, Math.round((totalSpent / settings.monthlySalary) * 100))
    : 0;

  const overspend = categoryBreakdown
    .map((item) => ({
      ...item,
      overBy:
        item.previousWeekAmount > 0
          ? Math.round(((item.amount - item.previousWeekAmount) / item.previousWeekAmount) * 100)
          : item.monthlyBudget > 0 && item.amount > item.monthlyBudget
            ? Math.round(((item.amount - item.monthlyBudget) / item.monthlyBudget) * 100)
            : 0
    }))
    .filter((item) => item.overBy > 0)
    .sort((left, right) => right.overBy - left.overBy)[0];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Analysis</Text>
        <View style={styles.monthNav}>
          <Pressable accessibilityLabel="Previous month" accessibilityRole="button" hitSlop={8} onPress={previousMonth}>
            <Ionicons color={colors.textSecondary} name="chevron-back" size={18} />
          </Pressable>
          <Text style={styles.month}>{monthLabel}</Text>
          <Pressable accessibilityLabel="Next month" accessibilityRole="button" hitSlop={8} onPress={nextMonth}>
            <Ionicons color={colors.textSecondary} name="chevron-forward" size={18} />
          </Pressable>
        </View>
      </View>

      <CategoryDonut
        data={categoryBreakdown}
        label={monthLabel}
        loading={loading}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      <SpendingTrend transactions={transactions} loading={loading} />

      {settings.monthlySalary > 0 && (
        <View style={styles.salaryCard}>
          <View style={styles.salaryHeader}>
            <View>
              <Text style={styles.salaryLabel}>Monthly Budget (Salary)</Text>
              <AmountText amount={settings.monthlySalary} size="medium" />
            </View>
            <View style={styles.savingsBadge}>
              <Text style={styles.savingsLabel}>{savingsPercentage}% Saved</Text>
            </View>
          </View>
          <View style={styles.salaryProgressTrack}>
            <LinearGradient
              colors={spentPercentage > 90 ? [colors.danger, "#FF8F8F"] : [colors.ink, colors.grayLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.salaryProgressFill, { width: `${spentPercentage}%` }]}
            />
          </View>
          <View style={styles.salaryFooter}>
            <Text style={styles.salaryMeta}>Spent ₹{totalSpent.toLocaleString("en-IN")}</Text>
            <Text style={styles.salaryMeta}>Remaining ₹{Math.max(0, savings).toLocaleString("en-IN")}</Text>
          </View>
        </View>
      )}

      <View style={styles.breakdown}>
        {displayedCategories.length === 0 ? (
          <Text style={styles.emptyText}>No category breakdown for this month yet.</Text>
        ) : (
          displayedCategories.map((item) => {
            const percentage = totalSpent > 0 ? Math.round((item.amount / totalSpent) * 100) : 0;

            return (
              <View key={item.id} style={styles.categoryRow}>
                <Text style={styles.categoryEmoji}>{item.emoji}</Text>
                <View style={styles.categoryBody}>
                  <View style={styles.categoryMeta}>
                    <Text style={styles.categoryName}>{item.name}</Text>
                    <Text style={styles.percentage}>{percentage}%</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { backgroundColor: item.color, width: `${percentage}%` }
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.amountContainer}>
                  <AmountText amount={item.amount} size="small" />
                </View>
              </View>
            );
          })
        )}
      </View>

      {overspend ? (
        <View style={[styles.alertCard, { borderColor: colors.warning }]}>
          <View style={[styles.alertBorder, { backgroundColor: colors.warning }]} />
          <Text style={styles.alertIcon}>⚠️</Text>
          <Text style={[styles.alertText, { color: colors.warning }]}>{`${overspend.name} is ${overspend.overBy}% over its comparison point`}</Text>
        </View>
      ) : null}

      <AIInsightCard loading={loading} text={aiInsight} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  content: {
    gap: spacing.xl,
    padding: spacing.xl,
    paddingBottom: 120
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: spacing.lg
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    letterSpacing: 0
  },
  monthNav: {
    alignItems: "center",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.full,
    flexDirection: "row",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs
  },
  month: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 0,
    minWidth: 92,
    textAlign: "center"
  },
  salaryCard: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  salaryHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  salaryLabel: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    marginBottom: 2
  },
  savingsBadge: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs
  },
  savingsLabel: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.caption
  },
  salaryProgressTrack: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    height: 10,
    overflow: "hidden"
  },
  salaryProgressFill: {
    borderRadius: radius.full,
    height: "100%"
  },
  salaryFooter: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  salaryMeta: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs
  },
  breakdown: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.lg,
    gap: spacing.md,
    padding: spacing.md
  },
  categoryRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  categoryEmoji: {
    fontSize: 22,
    textAlign: "center",
    width: 32
  },
  categoryBody: {
    flex: 1,
    gap: spacing.xs,
    justifyContent: "center"
  },
  categoryMeta: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  categoryName: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0,
    lineHeight: 18
  },
  percentage: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0,
    lineHeight: 18
  },
  progressTrack: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    height: 6,
    overflow: "hidden"
  },
  progressFill: {
    borderRadius: radius.full,
    height: "100%"
  },
  amountContainer: {
    alignItems: "flex-end",
    minWidth: 84
  },
  alertCard: {
    alignItems: "flex-start",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 64,
    overflow: "hidden",
    padding: spacing.md
  },
  alertBorder: {
    backgroundColor: colors.glassHighlight,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
    width: 3
  },
  alertIcon: {
    fontSize: 18,
    paddingTop: spacing.xxs
  },
  alertText: {
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0,
    lineHeight: 22
  },
  emptyText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0
  }
});
