import React, { useState, useEffect, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Switch,
  Animated,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { Transaction, Category, useMoneyStore } from "@/state/MoneyStore";
import { recordMerchantUsage } from "@/state/merchantMemory";
import { DatePickerModal } from "./DatePickerModal";

type EditExpenseSheetProps = {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
};

export function EditExpenseSheet({
  visible,
  transaction,
  onClose,
}: EditExpenseSheetProps) {
  const insets = useSafeAreaInsets();
  const { categories, updateTransaction, deleteTransaction, addTransaction } = useMoneyStore();

  // Baseline initial transaction snapshot for single-session dirtiness tracking
  const [initialTx, setInitialTx] = useState<Transaction | null>(null);

  // Form Fields
  const [merchant, setMerchant] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [paymentApp, setPaymentApp] = useState("Cash");
  const [noteText, setNoteText] = useState("");

  // Conditional Logic States
  const [alsoUseForFuture, setAlsoUseForFuture] = useState(false);
  const [alsoUpdatePast, setAlsoUpdatePast] = useState(false);
  const [pastMatchingCount, setPastMatchingCount] = useState(0);

  // UI States
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const [showDiscardAlert, setShowDiscardAlert] = useState(false);
  const [showUndoSnackbar, setShowUndoSnackbar] = useState(false);
  const [deletedTxSnapshot, setDeletedTxSnapshot] = useState<Transaction | null>(null);

  // Focus States
  const [isMerchantFocused, setIsMerchantFocused] = useState(false);
  const [isAmountFocused, setIsAmountFocused] = useState(false);

  // Category Expansion Animation
  const [categoryCardAnim] = useState(new Animated.Value(0));

  // Default Fallback Payment Apps
  const paymentAppList = useMemo(() => {
    const defaultApps = ["PhonePe", "GPay", "Paytm", "HDFC Bank", "ICICI Bank", "SBI", "Cash"];
    if (paymentApp && !defaultApps.includes(paymentApp)) {
      return [paymentApp, ...defaultApps];
    }
    return defaultApps;
  }, [paymentApp]);

  // Sync Form State when Transaction changes
  useEffect(() => {
    if (visible && transaction) {
      setInitialTx(transaction);
      setMerchant(transaction.merchant || "");
      setAmountStr(String(transaction.amount || ""));
      setDate(transaction.timestamp ? new Date(transaction.timestamp) : new Date());
      setPaymentApp(transaction.paymentApp || "Cash");
      setNoteText(transaction.reason?.includes("Auto-detected") ? "" : transaction.reason || "");

      const matchedCat = categories.find((c) => c.id === transaction.categoryId) ||
        categories.find((c) => c.id === "uncategorized") ||
        categories[0] || null;
      setSelectedCategory(matchedCat);

      setAlsoUseForFuture(false);
      setAlsoUpdatePast(false);
      setShowOverflowMenu(false);
      setShowDiscardAlert(false);
      setShowUndoSnackbar(false);
    }
  }, [visible, transaction, categories]);

  // Animate Category Card Expansion when category is changed
  const isCategoryChanged = useMemo(() => {
    if (!initialTx || !selectedCategory) return false;
    return selectedCategory.id !== initialTx.categoryId;
  }, [initialTx, selectedCategory]);

  useEffect(() => {
    Animated.timing(categoryCardAnim, {
      toValue: isCategoryChanged ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isCategoryChanged, categoryCardAnim]);

  // Validate Amount
  const parsedAmount = useMemo(() => {
    const num = parseFloat(amountStr);
    return isNaN(num) ? 0 : num;
  }, [amountStr]);

  const isAmountValid = parsedAmount > 0;
  const canSave = isAmountValid && Boolean(selectedCategory);

  // Save Expense Handler
  const handleSave = async () => {
    if (!canSave || !transaction || !selectedCategory) return;

    updateTransaction(transaction.id, {
      merchant: merchant.trim() || "Payment",
      amount: parsedAmount,
      categoryId: selectedCategory.id,
      paymentApp: paymentApp.trim(),
      reason: noteText.trim() || "Manual Expense",
      timestamp: date.toISOString(),
      status: "confirmed",
    });

    if (alsoUseForFuture && merchant.trim()) {
      await recordMerchantUsage(merchant.trim(), selectedCategory.id, paymentApp);
    }

    onClose();
  };

  // Delete Expense Handler
  const handleDelete = () => {
    setShowOverflowMenu(false);
    setShowDiscardAlert(true);
  };

  const confirmDiscard = async () => {
    setShowDiscardAlert(false);
    if (!transaction) return;

    setDeletedTxSnapshot(transaction);
    deleteTransaction(transaction.id);

    // Show 5s Undo Snackbar
    setShowUndoSnackbar(true);
    setTimeout(() => {
      setShowUndoSnackbar(false);
      onClose();
    }, 5000);
  };

  const handleUndoDelete = async () => {
    if (deletedTxSnapshot) {
      addTransaction({
        merchant: deletedTxSnapshot.merchant,
        amount: deletedTxSnapshot.amount,
        categoryId: deletedTxSnapshot.categoryId,
        paymentApp: deletedTxSnapshot.paymentApp || "Cash",
        reason: deletedTxSnapshot.reason || "Manual Expense",
      });
      setDeletedTxSnapshot(null);
      setShowUndoSnackbar(false);
    }
  };

  if (!visible || !transaction) return null;

  const refundedAmount = Number(transaction.refundedAmount) || 0;
  const sourceCaption = transaction.parsedSource || transaction.paymentApp;
  const formattedDate = date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheetContainer}>
          {/* Top Drag Handle */}
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {/* Top Bar Header */}
          <View style={styles.topBar}>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close"
              style={({ pressed }) => [styles.topBarBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close-outline" size={24} color={colors.textPrimary} />
            </Pressable>

            <Text style={styles.topBarTitle}>Edit expense</Text>

            <Pressable
              onPress={() => setShowOverflowMenu(!showOverflowMenu)}
              accessibilityLabel="More options"
              style={({ pressed }) => [styles.topBarBtn, pressed && styles.pressed]}
            >
              <Ionicons name="ellipsis-vertical" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          {/* Overflow Menu Popup */}
          {showOverflowMenu && (
            <View style={styles.overflowPopup}>
              <Pressable
                onPress={handleDelete}
                accessibilityLabel="Delete expense"
                style={({ pressed }) => [styles.overflowItem, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={18} color={colors.negative} />
                <Text style={styles.deleteText}>Delete expense</Text>
              </Pressable>
            </View>
          )}

          {/* Scrollable Sheet Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
            style={{ flexShrink: 1 }}
          >
            {/* HERO (Centered, no boxes) */}
            <View style={styles.heroSection}>
              {/* Selected Category 34px Circle Icon + Editable Merchant Name */}
              <View style={styles.merchantRow}>
                <View
                  style={[
                    styles.categoryCircle34,
                    { backgroundColor: selectedCategory?.color || colors.primaryContainer },
                  ]}
                >
                  <Ionicons
                    name={(selectedCategory?.emoji as any) || "pricetag"}
                    size={18}
                    color={colors.white}
                  />
                </View>

                <TextInput
                  style={[
                    styles.merchantInput,
                    isMerchantFocused && styles.inputFocused,
                  ]}
                  value={merchant}
                  onChangeText={setMerchant}
                  onFocus={() => setIsMerchantFocused(true)}
                  onBlur={() => setIsMerchantFocused(false)}
                  placeholder="Store or person"
                  placeholderTextColor={colors.textDisabled}
                  accessibilityLabel="Store or person"
                />
              </View>

              {/* Amount Entry Display */}
              <View style={styles.amountRow}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={[
                    styles.amountInput,
                    isAmountFocused && styles.inputFocused,
                    !isAmountValid && amountStr.length > 0 && styles.amountInputError,
                  ]}
                  value={amountStr}
                  onChangeText={setAmountStr}
                  onFocus={() => setIsAmountFocused(true)}
                  onBlur={() => setIsAmountFocused(false)}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textDisabled}
                  accessibilityLabel="Expense amount"
                />
              </View>

              {!isAmountValid && amountStr.length > 0 && (
                <View style={styles.helperWrap}>
                  <Text style={styles.amountErrorText}>Enter an amount greater than zero</Text>
                </View>
              )}

              {/* Date Selection Pill */}
              <View style={styles.dateCaptionRow}>
                <Pressable
                  onPress={() => setShowDatePicker(true)}
                  accessibilityLabel={`Date, ${formattedDate}`}
                  style={({ pressed }) => [styles.datePill, pressed && styles.pressed]}
                >
                  <Ionicons name="calendar-outline" size={14} color={colors.textPrimary} />
                  <Text style={styles.datePillText}>{formattedDate}</Text>
                </Pressable>

                {sourceCaption && (
                  <Text style={styles.sourceCaptionText}>{sourceCaption}</Text>
                )}
              </View>
            </View>

            {/* Refund Banner */}
            {refundedAmount > 0 && (
              <View style={styles.refundBanner}>
                <Ionicons name="arrow-undo-outline" size={16} color={colors.positive} />
                <Text style={styles.refundBannerText}>
                  Refund applied: ₹{refundedAmount.toLocaleString("en-IN")}
                </Text>
              </View>
            )}

            {/* CATEGORY CHIPS SECTION */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Category</Text>

              <View style={styles.wrappingChipsRow}>
                {categories.map((cat) => {
                  const isSelected = selectedCategory?.id === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat)}
                      accessibilityLabel={`Category, ${cat.name}`}
                      style={({ pressed }) => [
                        styles.categoryChip,
                        isSelected && styles.categoryChipSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={(cat.emoji as any) || "pricetag"}
                        size={16}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.categoryChipText,
                          isSelected && styles.categoryChipTextSelected,
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* EXPANDABLE CONDITIONAL CARD (when category changes) */}
            {selectedCategory && isCategoryChanged && (
              <Animated.View
                style={[
                  styles.conditionalCard,
                  {
                    opacity: categoryCardAnim,
                    transform: [
                      {
                        translateY: categoryCardAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-10, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.conditionalRow}>
                  <Text style={styles.conditionalText}>
                    Also use <Text style={styles.boldText}>{selectedCategory.name}</Text> for future payments to <Text style={styles.boldText}>{merchant.trim() || "merchant"}</Text>
                  </Text>
                  <Switch
                    value={alsoUseForFuture}
                    onValueChange={setAlsoUseForFuture}
                    trackColor={{ false: colors.borderSubtle, true: colors.primaryContainer }}
                    thumbColor={alsoUseForFuture ? colors.primary : colors.white}
                  />
                </View>

                {pastMatchingCount > 0 && (
                  <View style={styles.pastMatchingRow}>
                    <Text style={styles.conditionalText}>
                      Also update {pastMatchingCount} past {pastMatchingCount === 1 ? "expense" : "expenses"}
                    </Text>
                    <Switch
                      value={alsoUpdatePast}
                      onValueChange={setAlsoUpdatePast}
                      trackColor={{ false: colors.borderSubtle, true: colors.primaryContainer }}
                      thumbColor={alsoUpdatePast ? colors.primary : colors.white}
                    />
                  </View>
                )}
              </Animated.View>
            )}

            {/* PAID WITH SECTION */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Paid with</Text>
              <View style={styles.horizontalScrollWrap}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalChipsRow}
                >
                  {paymentAppList.map((appName) => {
                    const isSelected = paymentApp.toLowerCase() === appName.toLowerCase();
                    return (
                      <Pressable
                        key={appName}
                        onPress={() => setPaymentApp(appName)}
                        accessibilityLabel={`Paid with, ${appName}`}
                        style={({ pressed }) => [
                          styles.categoryChip,
                          isSelected && styles.categoryChipSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            isSelected && styles.categoryChipTextSelected,
                          ]}
                        >
                          {appName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <View style={styles.rightEdgeFade} pointerEvents="none" />
              </View>
            </View>

            {/* NOTE ROW */}
            <View style={styles.noteRow}>
              <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} />
              <TextInput
                style={styles.noteInput}
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Add a note"
                placeholderTextColor={colors.textDisabled}
                maxLength={60}
                accessibilityLabel="Expense note"
              />
            </View>
          </ScrollView>

          {/* FOOTER (Pinned at bottom, permanently blue Save button) */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              accessibilityLabel="Save expense"
              android_ripple={{ color: colors.rippleWhite }}
              style={({ pressed }) => [
                styles.saveButton,
                pressed && canSave && styles.pressed,
              ]}
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Date Selection Modal */}
        <DatePickerModal
          visible={showDatePicker}
          initialDate={date}
          onClose={() => setShowDatePicker(false)}
          onSelectDate={(d) => setDate(d)}
        />

        {/* Delete Confirmation Alert Dialog */}
        <Modal
          visible={showDiscardAlert}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setShowDiscardAlert(false)}
        >
          <View style={styles.alertBackdrop}>
            <View style={styles.alertDialog}>
              <Text style={styles.alertTitle}>Delete expense?</Text>
              <Text style={styles.alertBody}>
                This will remove the expense from your total spending and transaction history.
              </Text>

              <View style={styles.alertActions}>
                <Pressable
                  onPress={() => setShowDiscardAlert(false)}
                  style={styles.alertBtn}
                >
                  <Text style={styles.alertKeepText}>Keep</Text>
                </Pressable>

                <Pressable onPress={confirmDiscard} style={styles.alertBtn}>
                  <Text style={styles.alertDiscardText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* 5-second Undo Snackbar */}
        {showUndoSnackbar && (
          <View style={styles.snackbarContainer}>
            <Text style={styles.snackbarText}>Expense deleted</Text>
            <Pressable onPress={handleUndoDelete} style={styles.undoBtn}>
              <Text style={styles.undoBtnText}>Undo</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrim32,
  },
  sheetContainer: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    position: "relative",
  },
  handleWrap: {
    alignItems: "center",
    paddingVertical: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderSubtle,
  },
  topBar: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  topBarBtn: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  overflowPopup: {
    position: "absolute",
    top: 56,
    right: 16,
    backgroundColor: colors.bgSurface,
    borderRadius: 12,
    padding: 6,
    elevation: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    zIndex: 100,
  },
  overflowItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  deleteText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.negative,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
  heroSection: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  merchantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  categoryCircle34: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  merchantInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 18,
    color: colors.textPrimary,
    minWidth: 40,
    maxWidth: 200,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderVariant,
    borderStyle: "dashed",
    paddingVertical: 2,
    textAlign: "center",
  },
  inputFocused: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    borderStyle: "solid",
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  currencySymbol: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 28,
    color: colors.textSecondary,
  },
  amountInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 44,
    color: colors.textPrimary,
    minWidth: 60,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.borderVariant,
    borderStyle: "dashed",
    paddingVertical: 2,
    textAlign: "center",
  },
  amountInputError: {
    borderBottomWidth: 2,
    borderBottomColor: colors.negative,
    borderStyle: "solid",
  },
  helperWrap: {
    height: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  amountErrorText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.negative,
  },
  dateCaptionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  datePillText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textPrimary,
  },
  sourceCaptionText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  refundBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
    padding: 10,
    gap: 8,
  },
  refundBannerText: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.positive,
  },
  undoRefundBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoRefundText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.primary,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  wrappingChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  categoryChip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 160,
  },
  categoryChipSelected: {
    backgroundColor: colors.primaryContainer,
    borderWidth: 0,
    paddingLeft: 10,
  },
  categoryChipText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  categoryChipTextSelected: {
    fontFamily: fontFamily.bodyMedium,
    color: colors.primary,
  },
  newCategoryChip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: "dashed",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  newCategoryChipText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  conditionalCard: {
    backgroundColor: colors.bgBase,
    borderRadius: 16,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 12,
    gap: 10,
  },
  conditionalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pastMatchingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  conditionalText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
    marginRight: 10,
  },
  boldText: {
    fontFamily: fontFamily.bodyMedium,
    color: colors.textPrimary,
  },
  horizontalScrollWrap: {
    position: "relative",
  },
  horizontalChipsRow: {
    gap: 6,
    paddingRight: 28,
  },
  rightEdgeFade: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 28,
    backgroundColor: colors.transparent,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgMuted,
    gap: 12,
  },
  noteInput: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textPrimary,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.bgMuted,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  saveButton: {
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.white,
  },
  alertBackdrop: {
    flex: 1,
    backgroundColor: colors.scrim40,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  alertDialog: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: colors.bgSurface,
    borderRadius: 28,
    padding: 24,
    gap: 12,
    elevation: 8,
  },
  alertTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  alertBody: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  alertActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 12,
  },
  alertBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  alertKeepText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  alertDiscardText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.negative,
  },
  snackbarContainer: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: colors.textPrimary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    zIndex: 99999,
  },
  snackbarText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.white,
  },
  undoBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.darkTextLink,
  },
  pressed: {
    opacity: 0.88,
  },
});
