import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import { SpendBarChart } from "@/components/charts/SpendBarChart";
import { PaymentCaptureModal } from "@/components/modals/PaymentCaptureModal";
import { AmountText } from "@/components/ui/AmountText";
import { GradientCard } from "@/components/ui/GradientCard";
import { Transaction, useMoneyStore } from "@/state/MoneyStore";
import { parseNotification } from "@/utils/notificationParser";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

function TransactionRow({
  transaction,
  onEdit,
  onDelete
}: {
  transaction: Transaction;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}) {
  const { getCategoryById } = useMoneyStore();
  const category = getCategoryById(transaction.categoryId);
  const date = new Date(transaction.timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short"
  });

  return (
    <Pressable
      accessibilityLabel={`Open ${transaction.merchant} transaction`}
      accessibilityRole="button"
      onLongPress={() => onDelete(transaction)}
      onPress={() => onEdit(transaction)}
      style={({ pressed }) => [styles.transactionRow, pressed && styles.pressed]}
    >
      <View style={styles.transactionIcon}>
        <Text style={styles.transactionEmoji}>{category.emoji}</Text>
      </View>
      <View style={styles.transactionBody}>
        <Text style={styles.merchant}>{transaction.merchant}</Text>
        <Text style={styles.reason}>{`${transaction.reason} · ${category.name} · ${date}`}</Text>
      </View>
      <AmountText amount={-transaction.amount} color={colors.textPrimary} showSign size="small" />
    </Pressable>
  );
}

export function HomeScreen() {
  const {
    loading,
    monthLabel,
    totalSpent,
    topCategories,
    weeklySpend,
    monthTransactions,
    recentTransactions,
    categories,
    notifications,
    deleteTransaction,
    updateTransaction,
    resetVersion,
    settings,
    updateSettings,
    clearNotifications,
    transactions: allTransactions
  } = useMoneyStore();

  const todaySpent = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    return allTransactions
      .filter((tx) => tx.timestamp.startsWith(today))
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  }, [allTransactions]);
  const [displayAmount, setDisplayAmount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [magicInput, setMagicInput] = useState("");
  const [showMagic, setShowMagic] = useState(false);
  const [detectedMagic, setDetectedMagic] = useState<{ amount: number; merchant: string } | null>(null);

  const handleMagicScan = (text: string) => {
    setMagicInput(text);
    const parsed = parseNotification(text, "Magic Scan");
    if (parsed) {
      setDetectedMagic({ amount: parsed.amount, merchant: parsed.merchant });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setDetectedMagic(null);
    }
  };

  const saveMagic = () => {
    if (detectedMagic) {
      addTransactionFromNotification({
        amount: detectedMagic.amount,
        merchant: detectedMagic.merchant,
        paymentApp: "Magic Scan"
      });
      setShowMagic(false);
      setMagicInput("");
      setDetectedMagic(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  };

  const baseTransactions = showAllTransactions ? monthTransactions : recentTransactions;
  const transactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return baseTransactions.filter((transaction) => {
      const matchesCategory = !categoryFilter || transaction.categoryId === categoryFilter;
      const searchable = `${transaction.merchant} ${transaction.reason} ${transaction.paymentApp}`.toLowerCase();
      const matchesQuery = normalizedQuery.length === 0 || searchable.includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [baseTransactions, categoryFilter, query]);

  useEffect(() => {
    const startedAt = Date.now();
    const duration = 800;
    let frame = 0;

    const tick = () => {
      const progress = Math.min((Date.now() - startedAt) / duration, 1);
      setDisplayAmount(totalSpent * progress);

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [totalSpent]);

  useEffect(() => {
    setQuery("");
    setCategoryFilter(null);
    setShowAllTransactions(false);
  }, [resetVersion]);

  const confirmDelete = (transaction: Transaction) => {
    Alert.alert("Delete transaction?", transaction.merchant, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTransaction(transaction.id) }
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hey Haneef 👋</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityLabel="Magic scan"
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowMagic((prev) => !prev);
            }}
            style={({ pressed }) => [
              styles.iconButton,
              showMagic && styles.iconButtonActive,
              pressed && styles.pressed
            ]}
          >
            <Ionicons
              color={showMagic ? colors.white : colors.textPrimary}
              name="wand-outline"
              size={21}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="Toggle privacy mode"
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              updateSettings({ privacyMode: !settings.privacyMode });
            }}
            style={({ pressed }) => [
              styles.iconButton,
              settings.privacyMode && styles.iconButtonActive,
              pressed && styles.pressed
            ]}
          >
            <Ionicons
              color={settings.privacyMode ? colors.white : colors.textPrimary}
              name={settings.privacyMode ? "eye-off" : "eye"}
              size={21}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="Open notifications"
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNotifications((current) => !current);
            }}
            style={({ pressed }) => [
              styles.iconButton,
              showNotifications && styles.iconButtonActive,
              pressed && styles.pressed
            ]}
          >
            <Ionicons
              color={showNotifications ? colors.white : colors.textPrimary}
              name={showNotifications ? "notifications" : "notifications-outline"}
              size={21}
            />
            {notifications.length > 0 ? (
              <View style={styles.notificationBadge} />
            ) : null}
          </Pressable>
        </View>
      </View>

      {showNotifications ? (
        <Animated.View entering={FadeInUp.duration(300)} style={styles.notifications}>
          <View style={styles.notificationsHeader}>
            <Text style={styles.notificationsTitle}>Alerts</Text>
            {notifications.length > 0 && (
              <Pressable onPress={() => {
                clearNotifications();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}>
                <Text style={styles.clearAll}>Clear All</Text>
              </Pressable>
            )}
          </View>
          {notifications.length === 0 ? (
            <Text style={styles.notificationText}>No budget alerts right now.</Text>
          ) : (
            notifications.map((notification, index) => (
              <View key={notification} style={styles.notificationRow}>
                <View style={styles.redDot} />
                <Text style={styles.notificationText}>{notification}</Text>
              </View>
            ))
          )}
        </Animated.View>
      ) : null}

      {showMagic && (
        <Animated.View entering={FadeInUp.duration(400)} style={styles.magicCard}>
          <View style={styles.magicHeader}>
            <Text style={styles.magicTitle}>Magic Scan 🪄</Text>
            <Pressable onPress={() => setShowMagic(false)}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <TextInput
            multiline
            placeholder="Paste Bank SMS or Payment text here..."
            placeholderTextColor={colors.textDisabled}
            style={styles.magicInput}
            onChangeText={handleMagicScan}
            value={magicInput}
          />
          {detectedMagic && (
            <Animated.View entering={FadeInDown} style={styles.detectedContainer}>
              <View style={styles.detectedInfo}>
                <View style={styles.redDot} />
                <Text style={styles.detectedText}>
                  Detected ₹{detectedMagic.amount} for {detectedMagic.merchant}
                </Text>
              </View>
              <Pressable style={styles.magicSaveButton} onPress={saveMagic}>
                <Text style={styles.magicSaveText}>Confirm & Save</Text>
              </Pressable>
            </Animated.View>
          )}
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(100).duration(420)}>
        <GradientCard style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>Total Spent</Text>
              <AmountText amount={displayAmount} size="display" />
            </View>
            {settings.monthlySalary > 0 && (
              <View style={styles.savingsBadge}>
                <Text style={styles.savingsLabel}>
                  {Math.max(0, Math.round(((settings.monthlySalary - totalSpent) / settings.monthlySalary) * 100))}% saved
                </Text>
              </View>
            )}
          </View>

          {settings.monthlySalary > 0 && (
            <View style={styles.homeSalaryContainer}>
              <View style={styles.homeSalaryProgressTrack}>
                <View
                  style={[
                    styles.homeSalaryProgressFill,
                    {
                      width: `${Math.min(100, (totalSpent / settings.monthlySalary) * 100)}%`,
                      backgroundColor: (totalSpent / settings.monthlySalary) > 0.9 ? colors.danger : colors.white
                    }
                  ]}
                />
              </View>
              <View style={styles.homeSalaryFooter}>
                <Text style={styles.balanceSubtext}>{monthLabel}</Text>
                <Text style={styles.balanceSubtext}>Budget: ₹{settings.monthlySalary.toLocaleString("en-IN")}</Text>
              </View>
            </View>
          )}
          {!settings.monthlySalary && <Text style={styles.balanceSubtext}>{monthLabel}</Text>}
        </GradientCard>
      </Animated.View>

      <View style={styles.statsRow}>
        {settings.dailyLimit > 0 && (
          <Animated.View entering={FadeInDown.delay(200).duration(420)} style={styles.statCard}>
            <View style={styles.statHeader}>
              <Text style={styles.statEmoji}>📅</Text>
              <View style={styles.redDot} />
            </View>
            <Text style={styles.statName}>Today</Text>
            <AmountText amount={todaySpent} size="medium" />
            <View style={styles.miniProgress}>
              <View
                style={[
                  styles.miniProgressFill,
                  {
                    width: `${Math.min(100, (todaySpent / settings.dailyLimit) * 100)}%`,
                    backgroundColor: todaySpent > settings.dailyLimit ? colors.danger : colors.ink
                  }
                ]}
              />
            </View>
          </Animated.View>
        )}
        {topCategories.length === 0 ? (
          <View style={styles.emptyStats}>
            <Text style={styles.emptyText}>{loading ? "Loading spend..." : "Add a transaction to see top categories."}</Text>
          </View>
        ) : (
          topCategories.slice(0, settings.dailyLimit > 0 ? 1 : 2).map((item, index) => (
            <Animated.View
              entering={FadeInDown.delay(200 + (index + 1) * 100).duration(420)}
              key={item.id}
              style={styles.statCard}
            >
              <Text style={styles.statEmoji}>{item.emoji}</Text>
              <Text style={styles.statName}>{item.name}</Text>
              <AmountText amount={item.amount} size="medium" />
            </Animated.View>
          ))
        )}
      </View>

      <Animated.View entering={FadeInDown.delay(400).duration(420)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>This Week</Text>
          <Pressable
            accessibilityLabel="Toggle all transactions"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setShowAllTransactions((current) => !current)}
          >
            <Text style={styles.link}>{showAllTransactions ? "Recent" : "See all"}</Text>
          </Pressable>
        </View>
        <SpendBarChart data={weeklySpend} loading={loading} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500).duration(420)} style={styles.section}>
        <Text style={styles.sectionTitle}>{showAllTransactions ? "All This Month" : "Recent"}</Text>
        <TextInput
          accessibilityLabel="Search transactions"
          onChangeText={setQuery}
          placeholder="Search merchant, reason, app"
          placeholderTextColor={colors.textDisabled}
          style={styles.searchInput}
          value={query}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <Pressable
            accessibilityLabel="Show all categories"
            accessibilityRole="button"
            onPress={() => setCategoryFilter(null)}
            style={[styles.filterChip, !categoryFilter && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, !categoryFilter && styles.filterTextActive]}>All</Text>
          </Pressable>
          {categories.map((category) => (
            <Pressable
              accessibilityLabel={`Filter ${category.name}`}
              accessibilityRole="button"
              key={category.id}
              onPress={() => setCategoryFilter(category.id)}
              style={[styles.filterChip, categoryFilter === category.id && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, categoryFilter === category.id && styles.filterTextActive]}>
                {category.emoji} {category.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.transactionList}>
          {transactions.length === 0 ? (
            <Text style={styles.emptyText}>No matching transactions.</Text>
          ) : (
            transactions.map((item, index) => (
              <View key={item.id}>
                <TransactionRow onDelete={confirmDelete} onEdit={setEditingTransaction} transaction={item} />
                {index < transactions.length - 1 ? <View style={styles.divider} /> : null}
              </View>
            ))
          )}
        </View>
      </Animated.View>

      <PaymentCaptureModal
        onClose={() => setEditingTransaction(null)}
        onSave={(payload) => {
          if (editingTransaction) {
            updateTransaction(editingTransaction.id, {
              ...payload,
              timestamp: editingTransaction.timestamp
            });
          }
        }}
        transaction={
          editingTransaction
            ? {
                id: editingTransaction.id,
                amount: editingTransaction.amount,
                merchant: editingTransaction.merchant,
                paymentApp: editingTransaction.paymentApp,
                timestamp: new Date(editingTransaction.timestamp),
                reason: editingTransaction.reason,
                categoryId: editingTransaction.categoryId
              }
            : undefined
        }
        visible={Boolean(editingTransaction)}
      />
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
  headerActions: {
    flexDirection: "row",
    gap: spacing.xs
  },
  greeting: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    letterSpacing: 0
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.full,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    shadowColor: colors.glassShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    width: 48
  },
  iconButtonActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  notificationBadge: {
    backgroundColor: "#FF0000",
    borderRadius: 3,
    height: 6,
    position: "absolute",
    right: 12,
    top: 12,
    width: 6
  },
  notifications: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md
  },
  notificationsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4
  },
  notificationsTitle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.sm,
    textTransform: "uppercase"
  },
  clearAll: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs
  },
  notificationText: {
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    lineHeight: 20
  },
  notificationRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  redDot: {
    backgroundColor: "#FF0000",
    borderRadius: 2,
    height: 4,
    width: 4
  },
  magicCard: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.ink,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.xs
  },
  magicHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  magicTitle: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.sm,
    textTransform: "uppercase"
  },
  magicInput: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    minHeight: 80,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    textAlignVertical: "top"
  },
  detectedContainer: {
    backgroundColor: colors.bgBase,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm
  },
  detectedInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  detectedText: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.sm,
    color: colors.textPrimary
  },
  magicSaveButton: {
    backgroundColor: colors.ink,
    padding: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center"
  },
  magicSaveText: {
    color: colors.white,
    fontFamily: fontFamily.monoBold,
    fontSize: fontSize.xs,
    textTransform: "uppercase"
  },
  balanceCard: {
    minHeight: 160
  },
  balanceHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  savingsBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs
  },
  savingsLabel: {
    color: colors.white,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.caption
  },
  homeSalaryContainer: {
    gap: spacing.xs,
    marginTop: spacing.md
  },
  homeSalaryProgressTrack: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: radius.full,
    height: 6,
    overflow: "hidden"
  },
  homeSalaryProgressFill: {
    borderRadius: radius.full,
    height: "100%"
  },
  homeSalaryFooter: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  balanceLabel: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    letterSpacing: 0,
    marginBottom: spacing.xs
  },
  balanceSubtext: {
    color: "rgba(255, 255, 255, 0.72)",
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.md
  },
  statCard: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    gap: spacing.xs,
    minHeight: 128,
    padding: spacing.md
  },
  emptyStats: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    flex: 1,
    padding: spacing.lg
  },
  statEmoji: {
    fontSize: 24
  },
  statHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  statName: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    letterSpacing: 0
  },
  miniProgress: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    height: 4,
    marginTop: spacing.xxs,
    overflow: "hidden",
    width: "100%"
  },
  miniProgressFill: {
    borderRadius: radius.full,
    height: "100%"
  },
  section: {
    gap: spacing.md
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.lg,
    letterSpacing: 0
  },
  link: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  transactionList: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    overflow: "hidden"
  },
  searchInput: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    minHeight: 44,
    paddingHorizontal: spacing.md
  },
  filterRow: {
    gap: spacing.xs,
    paddingRight: spacing.xl
  },
  filterChip: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  filterChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  filterText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  filterTextActive: {
    color: colors.white
  },
  transactionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  pressed: {
    opacity: 0.76
  },
  transactionIcon: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  transactionEmoji: {
    fontSize: 22
  },
  transactionBody: {
    flex: 1,
    gap: spacing.xxs
  },
  merchant: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  reason: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  divider: {
    backgroundColor: colors.borderSubtle,
    height: 1,
    marginLeft: 72
  },
  emptyText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    padding: spacing.lg
  }
});
