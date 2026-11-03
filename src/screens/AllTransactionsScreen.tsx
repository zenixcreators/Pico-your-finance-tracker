import { useState, useMemo } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  TextInput,
  Alert,
  ScrollView
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMoneyStore, Transaction } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AmountText } from "@/components/ui/AmountText";
import { EditExpenseSheet } from "@/components/edit-expense/EditExpenseSheet";
import { exportTransactions } from "@/utils/exporterUtils";

import { PaymentCaptureModal } from "@/components/modals/PaymentCaptureModal";

function TransactionItem({ transaction, onPress, onLongPress }: { transaction: Transaction, onPress: () => void, onLongPress?: () => void }) {
  const { getCategoryById } = useMoneyStore();
  const category = getCategoryById(transaction.categoryId);
  const date = new Date(transaction.timestamp);
  const isValid = !isNaN(date.getTime());

  const dayStr = isValid ? date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Unknown Date";
  const timeStr = isValid ? date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "";
  const netAmount = Math.max(0, transaction.amount - (transaction.refundedAmount || 0));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
    >
      <View style={styles.transactionRow}>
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
      </View>
    </Pressable>
  );
}

export function AllTransactionsScreen({ onBack, selectedMonth }: { onBack: () => void; selectedMonth: Date }) {
  const { transactions, updateTransaction, addTransaction, categories, deleteTransaction } = useMoneyStore();
  const [search, setSearch] = useState("");
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = transactions.filter(t => !t.status || t.status === "confirmed");

    // Home's month navigator is the source of truth. Search and category are
    // refinements within that month, not alternate scopes.
    list = list.filter(t => {
      const date = new Date(t.timestamp);
      return !isNaN(date.getTime()) &&
        date.getFullYear() === selectedMonth.getFullYear() &&
        date.getMonth() === selectedMonth.getMonth();
    });

    if (search.trim()) {
      const lower = search.toLowerCase();
      list = list.filter(t =>
        t.merchant.toLowerCase().includes(lower) ||
        t.reason?.toLowerCase().includes(lower)
      );
    }

    if (selectedCategoryId) {
      list = list.filter(t => t.categoryId === selectedCategoryId);
    }

    return [...list].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [transactions, search, selectedCategoryId, selectedMonth]);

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
        "Are you sure you want to remove this log?",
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

  const handleExport = (format: "CSV" | "TXT") => {
    exportTransactions(transactions, categories, format);
  };

  const promptExport = () => {
    Alert.alert(
      "Export Data",
      "Choose your preferred export format.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "CSV File", onPress: () => handleExport("CSV") },
        { text: "Text File", onPress: () => handleExport("TXT") }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <NothingBackground tabName="Home" />
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.title}>All Transactions</Text>
          <Pressable onPress={promptExport} style={styles.exportBtn}>
            <Ionicons name="share-outline" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Input: 16px radius */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            placeholder="Search transactions..."
            placeholderTextColor={colors.textDisabled}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <Pressable
              onPress={() => setSelectedCategoryId(null)}
              style={[styles.filterChip, !selectedCategoryId && styles.filterChipActive]}
          >
              <Text style={[styles.filterChipText, !selectedCategoryId && styles.filterChipTextActive]}>All</Text>
          </Pressable>
          {categories.map(cat => (
              <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategoryId(cat.id === selectedCategoryId ? null : cat.id)}
                  style={[
                    styles.filterChip,
                    selectedCategoryId === cat.id && {
                      backgroundColor: colors.primaryContainer,
                      borderColor: colors.primary
                    }
                  ]}
              >
                  <Ionicons
                      name={cat.emoji as any}
                      size={14}
                      color={selectedCategoryId === cat.id ? colors.primary : colors.textSecondary}
                  />
                  <Text style={[styles.filterChipText, selectedCategoryId === cat.id && { color: colors.primary, fontFamily: fontFamily.bodyMedium }]}>{cat.name}</Text>
              </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
            <TransactionItem
                transaction={item}
                onPress={() => setEditingTransaction(item)}
                onLongPress={() => confirmDelete(item.id)}
            />
        )}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={32} color={colors.textDisabled} />
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        }
      />

      <EditExpenseSheet
        visible={!!editingTransaction}
        transaction={editingTransaction}
        onClose={() => setEditingTransaction(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary
  },
  exportBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md, // 16px radius for inputs
    paddingHorizontal: spacing.md,
    height: 48,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.textPrimary
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 88
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 72, // 72px tall list row requirement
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
    color: colors.textPrimary
  },
  timestampLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14, // 14px Roboto Regular #5F6368
    color: colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle
  },
  emptyState: {
    paddingTop: 80,
    alignItems: 'center',
    gap: spacing.sm
  },
  emptyText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  filterScroll: {
    gap: spacing.xs,
    paddingHorizontal: 2,
    marginTop: 2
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
  }
});
