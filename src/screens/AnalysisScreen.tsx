import { useState, useMemo, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { AIInsightCard } from "@/components/ui/AIInsightCard";
import { AmountText } from "@/components/ui/AmountText";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen, StaggeredRow } from "@/components/ui/AnimatedScreen";
import { CategoryBreakdown, useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type CategoryAnalyticsCardProps = {
  item: CategoryBreakdown;
  isSelected: boolean;
  onPress: () => void;
  transactionCount: number;
  lastUpdate: string | null;
  getRelativeTime: (ts: string | null) => string;
};

const CategoryAnalyticsCard = ({ item, isSelected, onPress, transactionCount, lastUpdate, getRelativeTime }: CategoryAnalyticsCardProps) => {
  const isOverBudget = item.monthlyBudget > 0 && item.amount > item.monthlyBudget;
  const progress = Math.min(100, (item.amount / (item.monthlyBudget || 1)) * 100);
  const excessProgress = item.monthlyBudget > 0 && item.amount > item.monthlyBudget
    ? Math.min(100, ((item.amount - item.monthlyBudget) / item.monthlyBudget) * 100)
    : 0;

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: isSelected ? item.color : colors.borderSubtle,
    borderWidth: isSelected ? 1.5 : 1,
    backgroundColor: colors.bgSurface,
  }));

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onPressIn={() => { scale.value = withSpring(0.98); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
    >
      <Animated.View style={[styles.card, animatedStyle]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardLead}>
            <View style={[styles.iconContainer, { backgroundColor: withOpacity(item.color || colors.primary, 0.12) }]}>
              <Ionicons name={item.emoji as any} size={22} color={item.color || colors.primary} />
            </View>
            <View>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardSubtitle}>
                <Text style={{ color: isOverBudget ? colors.negative : item.color, fontFamily: fontFamily.bodyMedium }}>
                    {Math.round((item.amount / (item.monthlyBudget || 1)) * 100)}%
                </Text> of ₹{item.monthlyBudget.toLocaleString()} budget
              </Text>
            </View>
          </View>
          <AmountText
            amount={item.amount}
            size="medium"
            color={isOverBudget ? colors.negative : colors.textPrimary}
          />
        </View>

        <View style={styles.progressSection}>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${progress}%`,
                  backgroundColor: item.color || colors.primary
                }
              ]}
            />
            {isOverBudget && (
                <View
                    style={[
                        styles.fill,
                        {
                            width: `${excessProgress}%`,
                            backgroundColor: colors.negative,
                            position: 'absolute',
                            left: 0,
                            opacity: 0.8
                        }
                    ]}
                />
            )}
          </View>
          <View style={styles.progressMeta}>
            <Text style={styles.remainingLabel}>
              {isOverBudget ? "Exceeded by " : "Remaining "}
              <Text style={{ color: isOverBudget ? colors.negative : colors.textPrimary, fontFamily: fontFamily.bodyMedium }}>
                ₹{Math.abs(item.monthlyBudget - item.amount).toLocaleString()}
              </Text>
            </Text>
            <Text style={styles.tertiaryInfo}>{transactionCount} {transactionCount === 1 ? "entry" : "entries"} • {getRelativeTime(lastUpdate)}</Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

export function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const {
    aiInsight,
    categoryBreakdown,
    loading,
    monthLabel,
    nextMonth,
    previousMonth,
    totalSpent,
    monthTransactions,
    settings
  } = useMoneyStore();

  const scrollRef = useRef<ScrollView>(null);
  const cardRefs = useRef<Record<string, View | null>>({});
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const activeCategories = categoryBreakdown.filter(c => c.monthlyBudget > 0);

  const scrollToCard = (id: string | null) => {
    setSelectedCategoryId(id);
    if (id && cardRefs.current[id]) {
        cardRefs.current[id]?.measureLayout(
            // @ts-ignore
            scrollRef.current?.getInnerViewNode(),
            (x, y) => {
                scrollRef.current?.scrollTo({ y: y - 20, animated: true });
            },
            () => {}
        );
    }
  };

  const transactionCounts = useMemo(() => {
    const counts: Record<string, { count: number; lastUpdate: string | null }> = {};
    monthTransactions.forEach(tx => {
      if (!counts[tx.categoryId]) {
        counts[tx.categoryId] = { count: 0, lastUpdate: null };
      }
      counts[tx.categoryId].count += 1;
      if (!counts[tx.categoryId].lastUpdate || new Date(tx.timestamp) > new Date(counts[tx.categoryId].lastUpdate!)) {
        counts[tx.categoryId].lastUpdate = tx.timestamp;
      }
    });
    return counts;
  }, [monthTransactions]);

  const getRelativeTime = (timestamp: string | null) => {
    if (!timestamp) return "Never";
    const now = new Date();
    const date = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  };

  const topPadding = Math.max(insets.top, 24) + 12;

  return (
    <View style={styles.screen}>
      <NothingBackground tabName="Analysis" />
      <AnimatedScreen>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingTop: topPadding }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Spending Insights</Text>
            <View style={styles.monthSelector}>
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
            </View>
          </View>

          {/* Donut Container */}
          <View style={styles.donutContainer}>
            <CategoryDonut
              data={categoryBreakdown}
              monthlySalary={settings?.monthlyBudget || 0}
              loading={loading}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={scrollToCard}
            />
            {activeCategories.length > 0 && (
              <View style={styles.chartLegend}>
                {activeCategories.slice(0, 5).map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => scrollToCard(selectedCategoryId === item.id ? null : item.id)}
                    style={[
                      styles.legendItem,
                      selectedCategoryId && selectedCategoryId !== item.id && { opacity: 0.3 }
                    ]}
                  >
                    <View style={[styles.legendDot, { backgroundColor: item.color || colors.primary }]} />
                    <Text style={styles.legendText} numberOfLines={1}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Breakdown List */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Category breakdown</Text>
              <View style={styles.badge}>
                  <Text style={styles.badgeText}>{categoryBreakdown.length} {categoryBreakdown.length === 1 ? "category" : "categories"}</Text>
              </View>
            </View>

            <View style={styles.cardList}>
              {categoryBreakdown.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No spending data for this period</Text>
                </View>
              ) : (
                categoryBreakdown.map((item, index) => (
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
                        onPress={() => setSelectedCategoryId(selectedCategoryId === item.id ? null : item.id)}
                        transactionCount={transactionCounts[item.id]?.count || 0}
                        lastUpdate={transactionCounts[item.id]?.lastUpdate || null}
                        getRelativeTime={getRelativeTime}
                      />
                    </View>
                  </StaggeredRow>
                ))
              )}
            </View>
          </View>

          <AIInsightCard loading={loading} text={aiInsight} />
        </ScrollView>
      </AnimatedScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  content: {
    padding: spacing.md,
    gap: spacing.xl,
    paddingBottom: 88
  },
  header: {
    paddingTop: spacing.xs,
    gap: 4
  },
  eyebrow: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    fontWeight: '500', // Medium 500, not bold
    color: colors.textPrimary,
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    paddingVertical: spacing.xl,
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chartLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    gap: spacing.md
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xs
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  badge: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12
  },
  cardList: {
    gap: spacing.md
  },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md
  },
  cardLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary
  },
  cardSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2
  },
  progressSection: {
    gap: spacing.xs
  },
  track: {
    height: 6,
    backgroundColor: colors.bgMuted,
    borderRadius: radius.full,
    overflow: 'hidden',
    position: 'relative'
  },
  fill: {
    height: '100%',
    borderRadius: radius.full
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2
  },
  remainingLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary
  },
  tertiaryInfo: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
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
  }
});
