import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";

import { SpendBarChart } from "@/components/charts/SpendBarChart";
import { PaymentCaptureModal } from "@/components/modals/PaymentCaptureModal";
import { AmountText } from "@/components/ui/AmountText";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen, StaggeredRow } from "@/components/ui/AnimatedScreen";
import { CategoryRowProgressBar } from "@/components/ui/CategoryRowProgressBar";
import { Transaction, useMoneyStore, CategoryBreakdown } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ReviewInboxScreen } from "./ReviewInboxScreen";
import { AllTransactionsScreen } from "./AllTransactionsScreen";
import { CategoryBreakdownGrid } from "@/components/home/CategoryBreakdownGrid";
import { QuickAddWidget } from "@/components/widgets/QuickAddWidget";
import { EditExpenseSheet } from "@/components/edit-expense/EditExpenseSheet";
import { useDeepLinking } from "@/hooks/useDeepLinking";

function TransactionRow({
  transaction,
  onPress,
  onLongPress,
}: {
  transaction: Transaction;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const { getCategoryById } = useMoneyStore();
  const category = getCategoryById(transaction.categoryId);
  const date = new Date(transaction.timestamp);
  const dayStr = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  const timeStr = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const netAmount = Math.max(0, transaction.amount - (transaction.refundedAmount || 0));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
      style={styles.transactionRow}
    >
      <View style={[styles.transactionIcon, { backgroundColor: withOpacity(category.color || colors.primary, 0.12) }]}>
        <Ionicons name={category.emoji as any} size={20} color={category.color || colors.primary} />
      </View>
      <View style={styles.transactionBody}>
        <Text style={styles.merchantLabel} numberOfLines={1}>{transaction.merchant}</Text>
        <Text style={styles.timestampLabel}>
          {`${category.name} • ${dayStr}, ${timeStr}`}
          {transaction.refundedAmount && transaction.refundedAmount > 0
            ? ` • Refunded ₹${transaction.refundedAmount.toLocaleString("en-IN")}`
            : ""}
        </Text>
      </View>
      <AmountText
        amount={-netAmount}
        color={colors.textPrimary}
        size="medium"
      />
    </Pressable>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const {
    monthLabel,
    totalSpent,
    todaySpent,
    settings,
    transactions,
    monthTransactions,
    categoryBreakdown,
    selectedMonth,
    previousMonth,
    nextMonth,
    categories,
    updateTransaction,
    addTransaction,
    deleteTransaction,
    getCategoryById
  } = useMoneyStore();

  const [selectedDayISO, setSelectedDayISO] = useState<string | null>(null);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [showReviewInbox, setShowReviewInbox] = useState(false);
  const [selectedFilterCategoryId, setSelectedFilterCategoryId] = useState<string | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  const pendingReviewItems = useMemo(
    () => transactions.filter((t) => t.status === "pending" || t.status === "needs_review"),
    [transactions]
  );
  const pendingReviewAmount = useMemo(
    () => pendingReviewItems.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [pendingReviewItems]
  );

  useDeepLinking({
    onEdit: (id) => {
      const found = transactions.find((t) => t.id === id);
      if (found) {
        setEditingTransaction(found);
      }
    },
    onReview: () => {
      setShowReviewInbox(true);
    },
    onAdd: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAddModal(true);
    },
  });

  const dashboardTodaySpend = useMemo(() => {
    const now = new Date();
    const isViewingCurrentMonth = selectedMonth.getMonth() === now.getMonth() &&
                                 selectedMonth.getFullYear() === now.getFullYear();

    return isViewingCurrentMonth ? todaySpent : 0;
  }, [selectedMonth, todaySpent]);

  const lastMonthSpend = useMemo(() => {
    const prev = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1);
    const prevYear = prev.getFullYear();
    const prevMonth = prev.getMonth();

    return transactions
        .filter(t => {
            const d = new Date(t.timestamp);
            return d.getFullYear() === prevYear && d.getMonth() === prevMonth;
        })
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [transactions, selectedMonth]);

  const diffPercent = lastMonthSpend > 0
    ? Math.round(((totalSpent - lastMonthSpend) / lastMonthSpend) * 100)
    : 0;

  const chartData = useMemo(() => {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const now = new Date();
    now.setHours(0,0,0,0);
    const dayOfWeek = now.getDay();
    const diffToMonday = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);

    const targetMonday = new Date(now);
    targetMonday.setDate(diffToMonday + (weekOffset * 7));
    targetMonday.setHours(0,0,0,0);

    return labels.map((label, index) => {
      const targetDay = new Date(targetMonday);
      targetDay.setDate(targetMonday.getDate() + index);

      const targetYear = targetDay.getFullYear();
      const targetMonth = targetDay.getMonth();
      const targetDate = targetDay.getDate();

      const dayTxs = transactions.filter((t) => {
        const d = new Date(t.timestamp);
        return (
          d.getFullYear() === targetYear &&
          d.getMonth() === targetMonth &&
          d.getDate() === targetDate
        );
      });

      const amount = dayTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      const fullDate = targetDay.toISOString().split('T')[0];

      const categorySums: Record<string, number> = {};
      dayTxs.forEach((t) => {
        const catId = t.categoryId || "uncategorized";
        categorySums[catId] = (categorySums[catId] || 0) + (Number(t.amount) || 0);
      });

      let dominantCategoryId: string | null = null;
      let maxCatSum = 0;
      Object.entries(categorySums).forEach(([catId, sum]) => {
        if (sum > maxCatSum) {
          maxCatSum = sum;
          dominantCategoryId = catId;
        }
      });

      const dominantCat = dominantCategoryId ? getCategoryById(dominantCategoryId) : null;
      const dominantColor = dominantCat ? dominantCat.color : colors.primary;
      const dominantIcon = dominantCat ? dominantCat.emoji : undefined;

      return {
        day: label,
        fullDate,
        amount,
        transactions: dayTxs.length,
        percentageOfLimit: Math.round((amount / settings.dailyLimit) * 100),
        dominantColor,
        dominantIcon
      };
    });
  }, [transactions, weekOffset, settings.dailyLimit, getCategoryById]);

  const filteredRecentTransactions = useMemo(() => {
    // Only show confirmed transactions
    let list = transactions.filter(t => !t.status || t.status === "confirmed");

    if (selectedDayISO) {
        list = list.filter(t => t.timestamp.startsWith(selectedDayISO));
    } else if (!selectedFilterCategoryId) {
        // Default to selected month when no category filter is selected
        const year = selectedMonth.getFullYear();
        const month = selectedMonth.getMonth();
        list = list.filter(t => {
            const d = new Date(t.timestamp);
            return d.getFullYear() === year && d.getMonth() === month;
        });
    }

    if (selectedFilterCategoryId) {
        list = list.filter(t => t.categoryId === selectedFilterCategoryId);
    }

    const sorted = [...list].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return selectedFilterCategoryId ? sorted : sorted.slice(0, 15);
  }, [selectedDayISO, transactions, selectedMonth, selectedFilterCategoryId]);

  const handleEditSave = (input: any) => {
    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        ...input,
        timestamp: input.timestamp || editingTransaction.timestamp,
      });
    } else {
      addTransaction(input);
    }
    setEditingTransaction(null);
  };

  const confirmDelete = (id: string) => {
    Alert.alert(
        "Delete Entry",
        "Are you sure you want to remove this transaction?",
        [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    deleteTransaction(id);
                }
            }
        ]
    );
  };

  if (showAllTransactions) {
    return <AllTransactionsScreen onBack={() => setShowAllTransactions(false)} />;
  }

  if (showReviewInbox) {
    return <ReviewInboxScreen onBack={() => setShowReviewInbox(false)} />;
  }

  const topPadding = Math.max(insets.top, 24) + 12;

  const effectiveBudget = settings.monthlyBudget > 0
    ? settings.monthlyBudget
    : categories.reduce((sum, c) => sum + (c.monthlyBudget || 0), 0);

  const homeBudgetRatio = effectiveBudget > 0 ? totalSpent / effectiveBudget : 0;

  return (
    <View style={styles.screen}>
      <NothingBackground tabName="Home" budgetRatio={homeBudgetRatio} />
      <AnimatedScreen>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPadding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.greetingGroup}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{(settings.userName || "U")[0].toUpperCase()}</Text>
              </View>
              <Text style={styles.title}>Hey {settings.userName || "User"}</Text>
            </View>
            <View style={styles.monthToggle}>
               <Pressable onPress={previousMonth} style={styles.navBtn}>
                  <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
               </Pressable>
               <Text style={styles.monthLabelText}>{monthLabel.split(" ")[0].slice(0, 3)}</Text>
               <Pressable onPress={nextMonth} style={styles.navBtn}>
                  <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
               </Pressable>
            </View>
          </View>

          {/* Needs Review Compact Banner */}
          {pendingReviewItems.length > 0 && (
            <Pressable onPress={() => setShowReviewInbox(true)} style={styles.reviewBanner}>
              <View style={styles.reviewBannerLeft}>
                <Ionicons name="notifications" size={18} color={colors.primary} />
                <Text style={styles.reviewBannerText}>
                  {pendingReviewItems.length} {pendingReviewItems.length === 1 ? "payment" : "payments"} awaiting confirmation
                </Text>
              </View>
              <View style={styles.badgePill}>
                <Text style={styles.badgeText}>{pendingReviewItems.length}</Text>
              </View>
            </Pressable>
          )}

          {/* Hero Spending Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
                <Text style={styles.heroLabel}>Total spending</Text>
                {lastMonthSpend > 0 ? (
                  <View style={[styles.trendBadge, { backgroundColor: diffPercent <= 0 ? withOpacity(colors.positive, 0.1) : withOpacity(colors.negative, 0.1) }]}>
                      <Ionicons
                          name={diffPercent <= 0 ? "trending-down" : "trending-up"}
                          size={12}
                          color={diffPercent <= 0 ? colors.positive : colors.negative}
                      />
                      <Text style={[styles.trendText, { color: diffPercent <= 0 ? colors.positive : colors.negative }]}>
                          {Math.abs(diffPercent)}%
                      </Text>
                  </View>
                ) : totalSpent > 0 ? (
                  <View style={[styles.trendBadge, { backgroundColor: colors.primaryContainer }]}>
                      <Text style={[styles.trendText, { color: colors.primary }]}>
                          New
                      </Text>
                  </View>
                ) : null}
            </View>
            <AmountText amount={totalSpent} size="display" color={colors.textPrimary} />
            <Text style={styles.heroFooter}>
              {pendingReviewItems.length > 0 && totalSpent === 0
                ? `${pendingReviewItems.length} ${pendingReviewItems.length === 1 ? "payment" : "payments"} awaiting confirmation`
                : totalSpent === 0 && monthTransactions.length === 0
                ? `No spends logged for ${monthLabel}`
                : lastMonthSpend === 0
                ? `${monthLabel} • initial cycle`
                : `${monthLabel} • vs last month`}
            </Text>
          </View>

          {/* Stat Cards */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>Today's spend</Text>
              <AmountText amount={dashboardTodaySpend} size="large" />
              <Text style={styles.statSub}>Current cycle</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>Daily budget</Text>
              <AmountText amount={settings.dailyLimit} size="large" color={colors.textSecondary} />
              <Text style={styles.statSub}>Target limit</Text>
            </View>
          </View>

          {/* Weekly Bar Chart */}
          <View>
             <View style={styles.chartNav}>
                <View style={styles.weekNav}>
                  <Pressable onPress={() => setWeekOffset(prev => prev - 1)} style={styles.weekBtn}>
                     <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
                  </Pressable>
                  <Pressable
                      onPress={() => setWeekOffset(0)}
                      style={[styles.weekBtn, weekOffset === 0 && styles.weekBtnDisabled]}
                      disabled={weekOffset === 0}
                  >
                     <Text style={styles.weekBtnText}>{weekOffset === 0 ? 'This week' : 'Reset'}</Text>
                  </Pressable>
                  <Pressable onPress={() => setWeekOffset(prev => prev + 1)} style={styles.weekBtn}>
                     <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
                  </Pressable>
                </View>
             </View>
             <SpendBarChart
              data={chartData}
              dailyLimit={settings.dailyLimit}
              onBarSelect={setSelectedDayISO}
             />
          </View>

          {/* Category Overview */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Category breakdown</Text>
              <Pressable onPress={() => navigation.navigate("Explore")}>
                <Text style={styles.clearBtn}>See all</Text>
              </Pressable>
            </View>
            <CategoryBreakdownGrid
              categoryBreakdown={categoryBreakdown}
              selectedCategoryId={selectedFilterCategoryId}
              onSelectCategory={(id) => {
                setSelectedFilterCategoryId(id === selectedFilterCategoryId ? null : id);
              }}
            />
          </View>

          {/* Recent Activity */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                  {selectedDayISO && !isNaN(new Date(selectedDayISO).getTime())
                      ? `${new Date(selectedDayISO).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                      : 'Recent activity'}
              </Text>
              {selectedDayISO || selectedFilterCategoryId ? (
                  <Pressable onPress={() => { setSelectedDayISO(null); setSelectedFilterCategoryId(null); }}>
                      <Text style={styles.clearBtn}>Clear filter</Text>
                  </Pressable>
              ) : (
                  <Pressable onPress={() => setShowAllTransactions(true)}>
                      <Text style={styles.clearBtn}>See all</Text>
                  </Pressable>
              )}
            </View>

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
            >
              <Pressable
                  onPress={() => setSelectedFilterCategoryId(null)}
                  style={[styles.filterChip, !selectedFilterCategoryId && styles.filterChipActive]}
              >
                  <Text style={[styles.filterChipText, !selectedFilterCategoryId && styles.filterChipTextActive]}>All</Text>
              </Pressable>
              {categories.map(cat => (
                  <Pressable
                      key={cat.id}
                      onPress={() => setSelectedFilterCategoryId(cat.id === selectedFilterCategoryId ? null : cat.id)}
                      style={[
                        styles.filterChip,
                        selectedFilterCategoryId === cat.id && {
                          backgroundColor: colors.primaryContainer,
                          borderColor: colors.primary
                        }
                      ]}
                  >
                      <Ionicons
                          name={cat.emoji as any}
                          size={14}
                          color={selectedFilterCategoryId === cat.id ? colors.primary : colors.textSecondary}
                      />
                      <Text style={[styles.filterChipText, selectedFilterCategoryId === cat.id && { color: colors.primary }]}>{cat.name}</Text>
                  </Pressable>
              ))}
            </ScrollView>

            {/* Staggered Transaction List */}
            <View style={styles.listCard}>
              {filteredRecentTransactions.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="checkmark-circle-outline" size={32} color={colors.textDisabled} />
                  <Text style={styles.emptyText}>You're all caught up</Text>
                </View>
              ) : (
                filteredRecentTransactions.map((item, index) => (
                  <StaggeredRow key={item.id} index={index}>
                    <TransactionRow
                      transaction={item}
                      onPress={() => setEditingTransaction(item)}
                      onLongPress={() => confirmDelete(item.id)}
                    />
                    {index < filteredRecentTransactions.length - 1 && <View style={styles.separator} />}
                  </StaggeredRow>
                ))
              )}
            </View>
          </View>

          {/* Add Expense Modal */}
          <PaymentCaptureModal
            visible={showAddModal}
            onClose={() => setShowAddModal(false)}
            onSave={(payload) => {
              addTransaction(payload);
              setShowAddModal(false);
            }}
          />

          {/* Edit Expense Sheet */}
          <EditExpenseSheet
            visible={!!editingTransaction}
            transaction={editingTransaction}
            onClose={() => setEditingTransaction(null)}
          />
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md, // Added space above the top of the page
    paddingBottom: 88,
    gap: spacing.lg,
  },
  widgetsContainer: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs
  },
  greetingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.primary,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  monthToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgSurface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 4
  },
  monthLabelText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textPrimary,
    minWidth: 32,
    textAlign: 'center'
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center'
  },
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 4,
  },
  reviewBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewBannerText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  badgePill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.white,
  },

  heroCard: {
    padding: spacing.xl,
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.xs,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill
  },
  trendText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12
  },
  heroFooter: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4
  },

  statsRow: {
    flexDirection: 'row',
    gap: spacing.md
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 2
  },
  statTitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2
  },
  statSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2
  },

  section: {
    gap: spacing.md,
    marginTop: spacing.xs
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
  clearBtn: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },

  listCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden'
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 72,
    paddingHorizontal: spacing.lg,
    gap: spacing.md
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center'
  },
  transactionBody: {
    flex: 1,
    gap: 2
  },
  merchantLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
    flexShrink: 1
  },
  timestampLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginHorizontal: spacing.lg
  },
  emptyState: {
    padding: spacing["3xl"],
    alignItems: 'center',
    gap: spacing.xs
  },
  emptyText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  filterScroll: {
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  filterChipActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary
  },
  filterChipText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium
  },
  chartNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs
  },
  weekNav: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center'
  },
  weekBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center'
  },
  weekBtnDisabled: {
    opacity: 0.5
  },
  weekBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary
  }
});
