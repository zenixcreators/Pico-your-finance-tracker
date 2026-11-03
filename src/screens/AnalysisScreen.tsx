import { useState, useMemo, useRef, useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  useReducedMotion,
} from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { getSectionEntering } from "@/animations/motion";

import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { AIInsightCard } from "@/components/ui/AIInsightCard";
import { AmountText } from "@/components/ui/AmountText";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { StaggeredRow } from "@/components/ui/AnimatedScreen";
import { CategoryBreakdown, useMoneyStore } from "@/state/MoneyStore";
import { colors, darkColors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type CategoryAnalyticsCardProps = {
  item: CategoryBreakdown;
  isSelected: boolean;
  onPress: () => void;
  totalSpent: number;
};

const CategoryAnalyticsCard = ({
  item,
  isSelected,
  onPress,
  totalSpent,
}: CategoryAnalyticsCardProps) => {
  const reduceMotion = useReducedMotion();
  const amount = Number(item.amount) || 0;
  const budget = Number(item.monthlyBudget) || 0;
  const hasBudget = budget > 0;
  const isOverBudget = hasBudget && amount > budget;
  const isApproachingBudget = hasBudget && !isOverBudget && amount / budget >= 0.8;
  const overAmount = isOverBudget ? amount - budget : 0;
  const remainingAmount = hasBudget && !isOverBudget ? budget - amount : 0;
  const utilizationPercent = hasBudget ? Math.round((amount / budget) * 100) : 0;
  const shareOfTotalPercent = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;

  const formattedBudget = "₹" + Math.round(budget).toLocaleString("en-IN");
  const formattedOver = "₹" + Math.round(overAmount).toLocaleString("en-IN");
  const formattedRemaining = "₹" + Math.round(remainingAmount).toLocaleString("en-IN");

  const meterProgress = hasBudget
    ? Math.min(100, Math.round((amount / budget) * 100))
    : totalSpent > 0
    ? Math.min(100, Math.round((amount / totalSpent) * 100))
    : 0;

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : scale.value }],
  }));

  const itemColor = item.color || colors.primary;
  const cardBg = isSelected ? withOpacity(itemColor, 0.08) : colors.bgSurface;
  const cardBorder = isSelected ? itemColor : colors.borderSubtle;

  const meterColor = isOverBudget
    ? colors.negative
    : isApproachingBudget
    ? "#D97706"
    : itemColor;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onPressIn={() => {
        if (!reduceMotion) scale.value = withSpring(0.985);
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.value = withSpring(1);
      }}
      android_ripple={{ color: "rgba(26, 115, 232, 0.08)" }}
    >
      <Animated.View
        style={[
          styles.card,
          animatedStyle,
          {
            backgroundColor: cardBg,
            borderColor: cardBorder,
            borderWidth: isSelected ? 1.5 : 1,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardLead}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: withOpacity(itemColor, 0.12) },
              ]}
            >
              <Ionicons name={item.emoji as any} size={18} color={itemColor} />
            </View>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.name}
            </Text>
          </View>
          <AmountText
            amount={item.amount}
            size="medium"
            color={colors.textPrimary}
          />
        </View>

        <View style={styles.progressSection}>
          <View style={styles.statusRow}>
            {hasBudget ? (
              isOverBudget ? (
                <View style={styles.overBadge}>
                  <Text style={styles.overBadgeText}>
                    {formattedOver} over budget
                  </Text>
                </View>
              ) : isApproachingBudget ? (
                <View style={styles.warnBadge}>
                  <Text style={styles.warnBadgeText}>
                    {formattedRemaining} left
                  </Text>
                </View>
              ) : (
                <Text style={styles.remainingText}>
                  {formattedRemaining} left
                </Text>
              )
            ) : (
              <Text style={styles.shareText}>
                {shareOfTotalPercent}% of total spending
              </Text>
            )}

            <Text style={styles.secondaryText}>
              {hasBudget ? `${utilizationPercent}% of ${formattedBudget}` : "No limit set"}
            </Text>
          </View>

          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${meterProgress}%`,
                  backgroundColor: meterColor,
                },
              ]}
            />
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

export function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const isDark = false;
  const focusKey = isFocused ? "focused" : "unfocused";
  const {
    aiInsight,
    categoryBreakdown,
    loading,
    monthLabel,
    nextMonth,
    previousMonth,
    totalSpent,
    settings
  } = useMoneyStore();

  const scrollRef = useRef<ScrollView>(null);
  const containerRef = useRef<View>(null);
  const cardRefs = useRef<Record<string, View | null>>({});
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const sortedCategories = useMemo(
    () => [...categoryBreakdown].sort((a, b) => b.amount - a.amount),
    [categoryBreakdown]
  );

  const legendCategories = useMemo(
    () => categoryBreakdown.filter(c => c.amount > 0 || c.monthlyBudget > 0),
    [categoryBreakdown]
  );

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? categoryBreakdown.find(c => c.id === selectedCategoryId) : null),
    [categoryBreakdown, selectedCategoryId]
  );

  const spentCategories = useMemo(
    () => [...categoryBreakdown].filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount),
    [categoryBreakdown]
  );

  const highestCat = spentCategories.length > 0 ? spentCategories[0] : null;
  const lowestCat = spentCategories.length > 0 ? spentCategories[spentCategories.length - 1] : null;

  const daysElapsed = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const labelParts = monthLabel.split(" ");
    if (labelParts.length === 2) {
      const labelMonthName = labelParts[0];
      const labelYear = parseInt(labelParts[1], 10);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const monthIndex = months.findIndex(m => labelMonthName.startsWith(m));

      if (monthIndex !== -1 && !isNaN(labelYear)) {
        if (labelYear === currentYear && monthIndex === currentMonth) {
          return Math.max(1, now.getDate());
        }
        const totalDays = new Date(labelYear, monthIndex + 1, 0).getDate();
        if (labelYear < currentYear || (labelYear === currentYear && monthIndex < currentMonth)) {
          return Math.max(1, totalDays);
        }
        return 1;
      }
    }
    return Math.max(1, now.getDate());
  }, [monthLabel]);

  const dailyAverage = Math.round(totalSpent / daysElapsed);

  useEffect(() => {
    if (selectedCategoryId) {
      const selectedIdx = sortedCategories.findIndex(c => c.id === selectedCategoryId);
      if (selectedIdx >= 5) {
        setIsExpanded(true);
      }
    }
  }, [selectedCategoryId, sortedCategories]);

  const toggleSelectCategory = (id: string | null) => {
    setSelectedCategoryId(selectedCategoryId === id ? null : id);
  };

  const visibleCategories = isExpanded ? sortedCategories : sortedCategories.slice(0, 5);

  const topPadding = Math.max(insets.top, 24) + 12;

  const isSelOverBudget = selectedCategory && selectedCategory.monthlyBudget > 0 && selectedCategory.amount > selectedCategory.monthlyBudget;
  const selShareOfTotal = selectedCategory && totalSpent > 0 ? Math.round((selectedCategory.amount / totalSpent) * 100) : 0;
  const selDiffAmount = selectedCategory && selectedCategory.monthlyBudget > 0 ? Math.abs(selectedCategory.monthlyBudget - selectedCategory.amount).toLocaleString("en-IN") : "0";
  const selBudgetAmount = selectedCategory && selectedCategory.monthlyBudget > 0 ? selectedCategory.monthlyBudget.toLocaleString("en-IN") : "0";
  const selPctOfBudget = selectedCategory && selectedCategory.monthlyBudget > 0 ? Math.round((selectedCategory.amount / selectedCategory.monthlyBudget) * 100) : 0;

  return (
    <View style={styles.screen}>
      <View style={styles.backgroundClip} pointerEvents="none">
        <NothingBackground tabName="Analysis" />
        <LinearGradient
          colors={["transparent", isDark ? darkColors.bgBase : colors.bgBase]}
          style={styles.gradientOverlay}
        />
      </View>

      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingTop: topPadding }]}
          showsVerticalScrollIndicator={false}
        >
          <View ref={containerRef} collapsable={false} style={styles.sectionsWrapper}>
            {/* Section 0: Header */}
            <Animated.View
              key={`${focusKey}-sec-0`}
              style={styles.header}
              entering={reduceMotion ? undefined : getSectionEntering(0, "rise")}
            >
              <Text style={styles.title}>Insights</Text>
              <View style={styles.navRow}>
                <Pressable onPress={previousMonth} style={styles.navBtn}>
                  <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
                </Pressable>
                <View style={styles.monthLabelWrapper}>
                  <Text style={styles.monthLabel}>{monthLabel}</Text>
                </View>
                <Pressable onPress={nextMonth} style={styles.navBtn}>
                  <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
                </Pressable>
              </View>
            </Animated.View>

            {/* Section 1: Donut Container Card */}
            <Animated.View
              key={`${focusKey}-sec-1`}
              style={styles.donutContainer}
              entering={reduceMotion ? undefined : getSectionEntering(1, "scaleIn")}
            >
              <View style={styles.donutRow}>
                <CategoryDonut
                  data={categoryBreakdown}
                  monthlySalary={settings?.monthlyBudget || 0}
                  loading={loading}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={toggleSelectCategory}
                />

                <View style={styles.metricsColumn}>
                  {selectedCategory ? (
                    <View style={styles.selectedDetailCard}>
                      <View style={styles.selectedCategoryHeader}>
                        <View style={[styles.selectedIconWrapper, { backgroundColor: withOpacity(selectedCategory.color || colors.primary, 0.12) }]}>
                          <Ionicons name={selectedCategory.emoji as any} size={16} color={selectedCategory.color || colors.primary} />
                        </View>
                        <Text style={styles.selectedCategoryName} numberOfLines={1}>
                          {selectedCategory.name}
                        </Text>
                      </View>

                      <AmountText amount={selectedCategory.amount} size="small" color={colors.textPrimary} />

                      <View style={styles.badgeRow}>
                        <View style={styles.m3Badge}>
                          <Text style={styles.m3BadgeText}>{selShareOfTotal}% of total</Text>
                        </View>
                      </View>

                      {selectedCategory.monthlyBudget > 0 ? (
                        <Text style={[styles.selectedBudgetStatusText, { color: isSelOverBudget ? colors.negative : colors.textSecondary }]}>
                          {isSelOverBudget ? `Exceeded by ₹${selDiffAmount}` : `Remaining ₹${selDiffAmount}`}
                          {` · ${selPctOfBudget}% of ₹${selBudgetAmount}`}
                        </Text>
                      ) : (
                        <Text style={styles.selectedBudgetStatusText}>No budget set</Text>
                      )}
                    </View>
                  ) : (
                    <View style={styles.unifiedMetricsCard}>
                      <View style={styles.metricRow}>
                        <View style={styles.metricHeader}>
                          <View style={[styles.m3Dot, { backgroundColor: highestCat?.color || colors.primary }]} />
                          <Text style={styles.metricLabel}>Highest</Text>
                        </View>
                        <View style={styles.metricDataRow}>
                          <Text style={styles.metricName} numberOfLines={1}>{highestCat ? highestCat.name : "—"}</Text>
                          {highestCat ? <AmountText amount={highestCat.amount} size="small" /> : null}
                        </View>
                      </View>

                      <View style={styles.metricDivider} />

                      <View style={styles.metricRow}>
                        <View style={styles.metricHeader}>
                          <View style={[styles.m3Dot, { backgroundColor: lowestCat?.color || colors.textSecondary }]} />
                          <Text style={styles.metricLabel}>Lowest</Text>
                        </View>
                        <View style={styles.metricDataRow}>
                          <Text style={styles.metricName} numberOfLines={1}>{lowestCat ? lowestCat.name : "—"}</Text>
                          {lowestCat ? <AmountText amount={lowestCat.amount} size="small" /> : null}
                        </View>
                      </View>

                      <View style={styles.metricDivider} />

                      <View style={styles.metricRow}>
                        <View style={styles.metricHeader}>
                          <Ionicons name="calendar-outline" size={11} color={colors.textSecondary} />
                          <Text style={styles.metricLabel}>Daily avg</Text>
                        </View>
                        <View style={styles.metricDataRow}>
                          <AmountText amount={dailyAverage} size="small" />
                        </View>
                      </View>
                    </View>
                  )}
                </View>
              </View>

              {legendCategories.length > 0 && (
                <View style={styles.chartLegend}>
                  {legendCategories.map((item) => {
                    const isChipSelected = selectedCategoryId === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => toggleSelectCategory(item.id)}
                        style={[
                          styles.m3FilterChip,
                          isChipSelected && {
                            backgroundColor: withOpacity(item.color || colors.primary, 0.12),
                            borderColor: item.color || colors.primary,
                          },
                          selectedCategoryId && !isChipSelected && { opacity: 0.5 }
                        ]}
                      >
                        <View style={[styles.legendDot, { backgroundColor: item.color || colors.primary }]} />
                        <Text style={[styles.legendText, isChipSelected && { color: colors.textPrimary, fontFamily: fontFamily.bodyMedium }]} numberOfLines={1}>
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </Animated.View>

            {/* Section 2: Category Breakdown List */}
            <Animated.View
              key={`${focusKey}-sec-2`}
              style={styles.section}
              entering={reduceMotion ? undefined : getSectionEntering(2, "rise")}
            >
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Category breakdown</Text>
              </View>

              <View style={styles.cardList}>
                {sortedCategories.length === 0 || totalSpent === 0 ? (
                  <View style={styles.emptyStateContainer}>
                    <View style={styles.emptyIconCircle}>
                      <Ionicons name="pie-chart-outline" size={24} color={colors.primary} />
                    </View>
                    <Text style={styles.emptyTitle}>No category breakdown yet</Text>
                    <Text style={styles.emptySubtitle}>
                      {`Category analytics for ${monthLabel} will appear here as soon as transactions are logged.`}
                    </Text>
                  </View>
                ) : (
                  visibleCategories.map((item, index) => (
                    <StaggeredRow key={item.id} index={index}>
                      <View
                        ref={(el) => {
                          cardRefs.current[item.id] = el;
                        }}
                        collapsable={false}
                      >
                        <CategoryAnalyticsCard
                          item={item}
                          isSelected={selectedCategoryId === item.id}
                          onPress={() => toggleSelectCategory(item.id)}
                          totalSpent={totalSpent}
                        />
                      </View>
                    </StaggeredRow>
                  ))
                )}
              </View>

              {sortedCategories.length > 5 && (
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIsExpanded(!isExpanded);
                  }}
                  style={styles.expandBtn}
                >
                  <Text style={styles.expandBtnText}>
                    {isExpanded ? "Show less" : `Show all (${sortedCategories.length})`}
                  </Text>
                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.primary}
                  />
                </Pressable>
              )}
            </Animated.View>

            {/* Section 3: AI Insight Card */}
            <Animated.View
              key={`${focusKey}-sec-3`}
              entering={reduceMotion ? undefined : getSectionEntering(3, "rise")}
            >
              <AIInsightCard loading={loading} text={aiInsight} />
            </Animated.View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  backgroundClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  sectionsWrapper: {
    gap: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 88,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bgSurface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  monthLabelWrapper: {
    paddingHorizontal: 8
  },
  monthLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  donutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    gap: spacing.md,
  },
  metricsColumn: {
    minWidth: 130,
    flex: 1,
  },
  unifiedMetricsCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 6,
  },
  metricRow: {
    gap: 2,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  m3Dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
  },
  metricLabel: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  metricDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  metricName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textPrimary,
    flex: 1,
  },
  metricDivider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    opacity: 0.5,
    marginVertical: 1,
  },
  selectedDetailCard: {
    backgroundColor: colors.bgElevated,
    padding: spacing.sm,
    borderRadius: radius.md,
    gap: 4,
  },
  selectedCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectedIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCategoryName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 1,
  },
  m3Badge: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  m3BadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 10,
    color: colors.primary,
  },
  selectedBudgetStatusText: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  chartLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs
  },
  m3FilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSurface,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full
  },
  legendText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  section: {
    gap: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardList: {
    gap: spacing.xs,
  },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    marginRight: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  progressSection: {
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overBadge: {
    backgroundColor: withOpacity(colors.negative, 0.12),
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  overBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    fontWeight: '600',
    color: colors.negative,
  },
  warnBadge: {
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  warnBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    fontWeight: '600',
    color: '#D97706',
  },
  remainingText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  shareText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  secondaryText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  track: {
    height: 6,
    backgroundColor: colors.bgMuted,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: 16,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginTop: spacing.xs,
  },
  expandBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  emptyState: {
    padding: spacing["3xl"],
    alignItems: 'center'
  },
  emptyText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center'
  },
  emptyStateContainer: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.xl,
    alignItems: "center",
    gap: 6,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 16,
    maxWidth: 260,
  },
});
