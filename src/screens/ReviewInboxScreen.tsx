import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, Alert } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useMoneyStore, Transaction } from "@/state/MoneyStore";
import { transactionRepository, normalizeStatus } from "@/state/transactionRepository";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AmountText } from "@/components/ui/AmountText";
import { EditExpenseSheet } from "@/components/edit-expense/EditExpenseSheet";
import { ConfirmModal } from "@/components/modals/ConfirmModal";
import { recordMerchantUsage } from "@/state/merchantMemory";
import { formatReasonLabel } from "@/utils/reviewRouting";
import { formatAppLabel } from "@/config/allowedPackages";

export function ReviewInboxScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const {
    transactions,
    updateTransaction,
    deleteDiscardedTransactions,
    getCategoryById,
  } = useMoneyStore();

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showDiscarded, setShowDiscarded] = useState(false);
  const [showConfirmClearModal, setShowConfirmClearModal] = useState(false);

  const pendingItems = useMemo(() => {
    return transactions.filter(
      (t) => normalizeStatus(t.status) === "pending"
    );
  }, [transactions]);

  const discardedItems = useMemo(() => {
    return transactions.filter(
      (t) => normalizeStatus(t.status) === "discarded"
    );
  }, [transactions]);

  const totalPendingAmount = useMemo(() => {
    return pendingItems.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [pendingItems]);

  const confirmableCount = useMemo(() => {
    return pendingItems.filter((t) => !t.reasons || t.reasons.length === 0).length;
  }, [pendingItems]);

  const handleConfirm = async (tx: Transaction) => {
    await transactionRepository.mutateStatus(tx.id, "confirmed", "ui");
    if (tx.merchant && tx.categoryId) {
      await recordMerchantUsage(tx.merchant, tx.categoryId, tx.paymentApp);
    }
  };

  const handleDiscard = async (tx: Transaction) => {
    await transactionRepository.mutateStatus(tx.id, "discarded", "ui");
  };

  const handleRestore = async (tx: Transaction) => {
    await transactionRepository.mutateStatus(tx.id, "pending", "ui");
  };

  const handleUndoRefund = (tx: Transaction) => {
    const updated: Transaction = {
      ...tx,
      refundedAmount: 0,
      updatedAt: new Date().toISOString(),
    };
    updateTransaction(tx.id, updated);
  };

  const handleConfirmAll = async () => {
    const hardFlags = new Set(["CONFIDENCE_TOO_LOW", "AMOUNT_AMBIGUOUS", "POSSIBLE_DUPLICATE"]);
    for (const tx of pendingItems) {
      const hasHardFlag = tx.reasons?.some((r) => hardFlags.has(r));
      if (!hasHardFlag) {
        await handleConfirm(tx);
      }
    }
  };

  const handleClearAllDiscarded = async () => {
    if (discardedItems.length === 0) return;
    await deleteDiscardedTransactions();
    setShowDiscarded(false);
  };

  const topPadding = Math.max(insets.top, 24) + 12;

  const renderItem = ({ item }: { item: Transaction }) => {
    const category = getCategoryById(item.categoryId);
    const date = new Date(item.timestamp);
    const dateStr = !isNaN(date.getTime())
      ? date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
      : "";

    const appLabel = formatAppLabel(item.paymentApp);
    const isDiscarded = normalizeStatus(item.status) === "discarded";

    return (
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <View style={styles.merchantGroup}>
            <View style={[styles.categoryIconBox, { backgroundColor: withOpacity(category.color || colors.primary, 0.12) }]}>
              <Ionicons name={category.emoji as any} size={20} color={category.color || colors.primary} />
            </View>
            <View style={styles.merchantTextGroup}>
              <Text style={styles.merchantName} numberOfLines={1}>{item.merchant}</Text>
              <Text style={styles.metaSub} numberOfLines={1}>{`${category.name} • ${appLabel} • ${dateStr}`}</Text>
            </View>
          </View>
          <AmountText amount={-item.amount} size="medium" />
        </View>

        {item.reasons && item.reasons.length > 0 ? (
          <View style={styles.reasonBadge}>
            <Ionicons name="information-circle" size={14} color={colors.warning} />
            <Text style={styles.reasonText}>{item.reasons.map(formatReasonLabel).join(" · ")}</Text>
          </View>
        ) : null}

        {item.refundedAmount && item.refundedAmount > 0 ? (
          <View style={styles.refundBadge}>
            <Ionicons name="arrow-undo-outline" size={14} color={colors.positive} />
            <Text style={styles.refundText}>Refund applied: ₹{item.refundedAmount.toLocaleString("en-IN")}</Text>
            <Pressable onPress={() => handleUndoRefund(item)} style={styles.undoBtn}>
              <Text style={styles.undoBtnText}>Undo</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.cardActions}>
          {isDiscarded ? (
            <Pressable
              onPress={() => handleRestore(item)}
              android_ripple={{ color: colors.rippleBlue }}
              style={styles.restoreBtn}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.primary} />
              <Text style={styles.restoreBtnText}>Restore</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                onPress={() => handleDiscard(item)}
                android_ripple={{ color: colors.rippleRed }}
                style={styles.dismissBtn}
              >
                <Text style={styles.dismissBtnText}>Discard</Text>
              </Pressable>

              <Pressable
                onPress={() => setEditingTransaction(item)}
                android_ripple={{ color: colors.rippleBlue }}
                style={styles.editBtn}
              >
                <Text style={styles.editBtnText}>Edit</Text>
              </Pressable>

              <Pressable
                onPress={() => handleConfirm(item)}
                android_ripple={{ color: colors.rippleWhite }}
                style={styles.confirmBtn}
              >
                <Ionicons name="checkmark" size={16} color={colors.white} />
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <NothingBackground tabName="Home" />
      <View style={[styles.container, { paddingTop: topPadding }]}>
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.title}>Review expenses</Text>
          {confirmableCount > 0 ? (
            <Pressable onPress={handleConfirmAll} style={styles.confirmAllHeaderBtn} accessibilityLabel={`Confirm ${confirmableCount} payments`}>
              <Text style={styles.confirmAllHeaderText}>Confirm ({confirmableCount})</Text>
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>{pendingItems.length} items to review</Text>
          <AmountText amount={totalPendingAmount} size="small" color={colors.textSecondary} />
        </View>

        <FlatList
          data={showDiscarded ? discardedItems : pendingItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            discardedItems.length > 0 ? (
              <View style={styles.discardedHeaderBanner}>
                <Pressable
                  onPress={() => setShowDiscarded((prev) => !prev)}
                  style={styles.toggleDiscardedRow}
                >
                  <Text style={styles.toggleDiscardedText}>
                    {showDiscarded ? "Show pending items" : `View ${discardedItems.length} discarded items`}
                  </Text>
                  <Ionicons
                    name={showDiscarded ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.primary}
                  />
                </Pressable>

                {showDiscarded && (
                  <Pressable
                    onPress={handleClearAllDiscarded}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    android_ripple={{ color: colors.rippleRed }}
                    style={({ pressed }) => [styles.clearDiscardedBtn, pressed && { opacity: 0.7 }]}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.negative} />
                    <Text style={styles.clearDiscardedText}>Clear all</Text>
                  </Pressable>
                )}
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-circle-outline" size={48} color={colors.positive} />
              <Text style={styles.emptyTitle}>
                {showDiscarded ? "No discarded items" : "All caught up"}
              </Text>
              <Text style={styles.emptySub}>
                {showDiscarded ? "Removed expenses are kept for 7 days." : "No expenses need review."}
              </Text>
            </View>
          }
        />

        <EditExpenseSheet
          visible={!!editingTransaction}
          transaction={editingTransaction}
          onClose={() => setEditingTransaction(null)}
        />

        <ConfirmModal
          visible={showConfirmClearModal}
          title="Delete all discarded items?"
          message={`This will permanently delete ${discardedItems.length} discarded item${discardedItems.length === 1 ? "" : "s"} from storage.`}
          confirmText="Delete all"
          destructive
          onConfirm={async () => {
            await deleteDiscardedTransactions();
            setShowDiscarded(false);
          }}
          onClose={() => setShowConfirmClearModal(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgBase,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  confirmAllHeaderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
  },
  confirmAllHeaderText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.primary,
  },
  summaryBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: 16,
  },
  summaryText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  discardedHeaderBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  toggleDiscardedRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
  },
  clearDiscardedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: withOpacity(colors.negative, 0.12),
    borderRadius: radius.md,
  },
  clearDiscardedText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.negative,
  },
  toggleDiscardedText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  listContent: {
    paddingBottom: 60,
    gap: 12,
  },
  reviewCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  merchantGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  categoryIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  merchantTextGroup: {
    flex: 1,
  },
  merchantName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  metaSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  reasonBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: withOpacity(colors.warning, 0.12),
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  reasonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textWarning,
    flex: 1,
  },
  refundBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.positiveContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.xs,
  },
  refundText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.positive,
    flex: 1,
  },
  undoBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.xs,
    backgroundColor: colors.bgSurface,
  },
  undoBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.negative,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 4,
  },
  dismissBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
  },
  dismissBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  editBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
  },
  editBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  confirmBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.white,
  },
  restoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
  },
  restoreBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  emptyState: {
    paddingTop: 60,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  emptySub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
