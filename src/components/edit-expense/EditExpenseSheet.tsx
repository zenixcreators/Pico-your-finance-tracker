import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
  Switch,
  useWindowDimensions,
  AccessibilityInfo,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useReducedMotion,
  Easing,
  runOnJS,
  useAnimatedKeyboard,
  cancelAnimation,
  FadeIn,
  FadeOut,
} from "react-native-reanimated";

import { useMoneyStore, Transaction } from "@/state/MoneyStore";
import { transactionRepository } from "@/state/transactionRepository";
import { recordMerchantUsage } from "@/state/merchantMemory";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import { AddCategoryModal } from "@/components/modals/AddCategoryModal";
import { DatePickerModal } from "./DatePickerModal";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type EditExpenseSheetProps = {
  transaction: Transaction | null;
  visible: boolean;
  onClose: () => void;
};

type FormSnapshot = {
  amount: number;
  merchant: string;
  categoryId: string;
  paymentApp: string;
  note: string;
  refundedAmount: number;
  timestampMs: number;
};

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "GPay", "PhonePe", "Paytm", "Cred"];

export function EditExpenseSheet({
  transaction,
  visible,
  onClose,
}: EditExpenseSheetProps) {
  const appName = Constants.expoConfig?.name || "MoneyOS";
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { categories, transactions, addCategory } = useMoneyStore();

  const [isMounted, setIsMounted] = useState(visible);

  // Form State
  const [amountText, setAmountText] = useState(() =>
    transaction?.amount ? String(transaction.amount) : ""
  );
  const [merchant, setMerchant] = useState(() => transaction?.merchant ?? "");
  const [paymentApp, setPaymentApp] = useState(() => transaction?.paymentApp ?? "Cash");
  const [selectedCatId, setSelectedCatId] = useState(() => {
    if (!transaction) return categories[0]?.id ?? "";
    const match = categories.find(
      (c) => c.id === transaction.categoryId || c.name.toLowerCase() === transaction.categoryId.toLowerCase()
    );
    return match?.id || transaction.categoryId || categories[0]?.id || "";
  });
  const [noteText, setNoteText] = useState(() => transaction?.reason ?? "");
  const [dateVal, setDateVal] = useState<Date>(() =>
    transaction?.timestamp ? new Date(transaction.timestamp) : new Date()
  );
  const [refundedAmount, setRefundedAmount] = useState<number>(
    () => transaction?.refundedAmount ?? 0
  );

  const [alsoUseForFuture, setAlsoUseForFuture] = useState(true);
  const [alsoUpdatePast, setAlsoUpdatePast] = useState(false);

  // Baseline Snapshot for Dirty Detection
  const [baselineSnapshot, setBaselineSnapshot] = useState<FormSnapshot | null>(null);

  // UI Modals & Popups
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const [showDiscardAlert, setShowDiscardAlert] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAddCatModal, setShowAddCatModal] = useState(false);

  // Snackbars & Focus
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [lastDeletedTx, setLastDeletedTx] = useState<Transaction | null>(null);
  const [merchantFocused, setMerchantFocused] = useState(false);
  const [amountFocused, setAmountFocused] = useState(false);
  const [saving, setSaving] = useState(false);

  // Ref to ensure baseline is captured ONCE per open session
  const loadedSessionKeyRef = React.useRef<string | null>(null);

  // Resync prefill state & baseline snapshot ONCE when modal opens
  useEffect(() => {
    if (visible && transaction) {
      const sessionKey = `${transaction.id}_open`;
      if (loadedSessionKeyRef.current !== sessionKey) {
        loadedSessionKeyRef.current = sessionKey;

        const match = categories.find(
          (c) => c.id === transaction.categoryId || c.name.toLowerCase() === transaction.categoryId.toLowerCase()
        );
        const initialCatId = match?.id || transaction.categoryId || categories[0]?.id || "";
        const initialAmount = Number(transaction.amount) || 0;
        const initialMerchant = (transaction.merchant || "").trim();
        const initialPaymentApp = (transaction.paymentApp || "Cash").trim();
        const initialNote = (transaction.reason || "").trim();
        const initialRefund = Number(transaction.refundedAmount) || 0;
        const initialTime = new Date(transaction.timestamp).getTime();

        setAmountText(initialAmount ? String(initialAmount) : "");
        setMerchant(initialMerchant);
        setPaymentApp(initialPaymentApp);
        setSelectedCatId(initialCatId);
        setNoteText(initialNote);
        setDateVal(isNaN(initialTime) ? new Date() : new Date(initialTime));
        setRefundedAmount(initialRefund);
        setAlsoUseForFuture(true);
        setAlsoUpdatePast(false);

        setBaselineSnapshot({
          amount: initialAmount,
          merchant: initialMerchant,
          categoryId: initialCatId,
          paymentApp: initialPaymentApp,
          note: initialNote,
          refundedAmount: initialRefund,
          timestampMs: isNaN(initialTime) ? 0 : initialTime,
        });
      }
    } else if (!visible) {
      loadedSessionKeyRef.current = null;
    }
  }, [visible, transaction?.id, categories]);

  // Selected Category Object
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === selectedCatId) || {
      id: selectedCatId,
      name: "Category",
      color: colors.primary,
      emoji: "pricetag",
      monthlyBudget: 0,
    };
  }, [categories, selectedCatId]);

  const originalCatId = baselineSnapshot?.categoryId || transaction?.categoryId || "";
  const categoryHasChanged = selectedCatId !== originalCatId;

  // Past matching count
  const pastMatchingCount = useMemo(() => {
    const norm = merchant.trim().toLowerCase();
    if (!norm || !transaction?.id) return 0;
    return transactions.filter(
      (t) =>
        t.id !== transaction.id &&
        t.merchant.trim().toLowerCase() === norm &&
        t.categoryId !== selectedCatId
    ).length;
  }, [merchant, selectedCatId, transaction, transactions]);

  // Dirty State & Validation
  const numericAmount = parseInt(amountText.replace(/[^\d]/g, ""), 10) || 0;
  const isAmountValid = numericAmount > 0;
  const isMerchantValid = merchant.trim().length > 0;

  const isDirty = useMemo(() => {
    if (!baselineSnapshot) return false;

    const amountChanged = numericAmount !== baselineSnapshot.amount;
    const merchantChanged = merchant.trim() !== baselineSnapshot.merchant;
    const categoryChanged = selectedCatId !== baselineSnapshot.categoryId;
    const paymentAppChanged = paymentApp.trim() !== baselineSnapshot.paymentApp;
    const noteChanged = noteText.trim() !== baselineSnapshot.note;
    const refundChanged = Number(refundedAmount || 0) !== baselineSnapshot.refundedAmount;
    const dateChanged = Math.abs(dateVal.getTime() - baselineSnapshot.timestampMs) > 1000;

    return (
      amountChanged ||
      merchantChanged ||
      categoryChanged ||
      paymentAppChanged ||
      noteChanged ||
      refundChanged ||
      dateChanged
    );
  }, [
    baselineSnapshot,
    numericAmount,
    merchant,
    selectedCatId,
    paymentApp,
    noteText,
    refundedAmount,
    dateVal,
  ]);

  const canSave = isAmountValid && isMerchantValid && !saving;

  // Animation values
  const sheetHeight = Math.min(580, Math.round(screenHeight * 0.92));
  const sheetTranslateY = useSharedValue(visible ? 0 : sheetHeight);
  const backdropOpacity = useSharedValue(visible ? 0.32 : 0);

  const customEasing = Easing.bezier(0.2, 0, 0, 1);
  const keyboard = useAnimatedKeyboard();

  const handleFinishClose = useCallback(() => {
    setIsMounted(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      if (reduceMotion) {
        sheetTranslateY.value = 0;
        backdropOpacity.value = 0.32;
      } else {
        sheetTranslateY.value = sheetHeight;
        backdropOpacity.value = 0;

        sheetTranslateY.value = withTiming(0, { duration: 280, easing: customEasing });
        backdropOpacity.value = withTiming(0.32, { duration: 280, easing: customEasing });
      }
    } else if (isMounted) {
      Keyboard.dismiss();
      if (reduceMotion) {
        sheetTranslateY.value = sheetHeight;
        backdropOpacity.value = 0;
        handleFinishClose();
      } else {
        backdropOpacity.value = withTiming(0, { duration: 220, easing: customEasing });
        sheetTranslateY.value = withTiming(
          sheetHeight,
          { duration: 220, easing: customEasing },
          (finished) => {
            if (finished) {
              runOnJS(handleFinishClose)();
            }
          }
        );
      }
    }

    return () => {
      cancelAnimation(sheetTranslateY);
      cancelAnimation(backdropOpacity);
    };
  }, [visible]);

  const performCloseAnimation = useCallback(() => {
    Keyboard.dismiss();
    setShowOverflowMenu(false);
    setShowDiscardAlert(false);

    if (reduceMotion) {
      sheetTranslateY.value = sheetHeight;
      backdropOpacity.value = 0;
      handleFinishClose();
    } else {
      backdropOpacity.value = withTiming(0, { duration: 220, easing: customEasing });
      sheetTranslateY.value = withTiming(
        sheetHeight,
        { duration: 220, easing: customEasing },
        (finished) => {
          if (finished) {
            runOnJS(handleFinishClose)();
          }
        }
      );
    }
  }, [reduceMotion, sheetHeight, handleFinishClose]);

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowDiscardAlert(true);
    } else {
      performCloseAnimation();
    }
  };

  const handleSave = async () => {
    if (!canSave || !transaction || saving) return;

    setSaving(true);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    }

    const cleanMerchant = merchant.trim();

    try {
      // 1. Update merchant memory if switch ON and category changed
      if (alsoUseForFuture && categoryHasChanged && cleanMerchant) {
        await recordMerchantUsage(cleanMerchant, selectedCategory.id, paymentApp);
      }

      // 2. Also update past matching transactions if checked
      if (alsoUpdatePast && pastMatchingCount > 0) {
        const norm = cleanMerchant.toLowerCase();
        const pastTxs = transactions.filter(
          (t) =>
            t.id !== transaction.id &&
            t.merchant.trim().toLowerCase() === norm &&
            t.categoryId !== selectedCategory.id
        );
        for (const pastTx of pastTxs) {
          await transactionRepository.upsert({
            ...pastTx,
            categoryId: selectedCategory.id,
            updatedAt: new Date().toISOString(),
          });
        }
      }

      // 3. Upsert edited transaction preserving ALL original fields
      const updatedTx: Transaction = {
        ...transaction,
        amount: numericAmount,
        merchant: cleanMerchant,
        reason: noteText.trim() || "Manual entry",
        categoryId: selectedCategory.id,
        paymentApp,
        timestamp: dateVal.toISOString(),
        refundedAmount,
        status: transaction.status === "needs_review" ? "confirmed" : transaction.status,
        updatedAt: new Date().toISOString(),
      };

      await transactionRepository.upsert(updatedTx);

      // 4. Update baseline snapshot upon successful save
      setBaselineSnapshot({
        amount: numericAmount,
        merchant: cleanMerchant,
        categoryId: selectedCategory.id,
        paymentApp,
        note: noteText.trim() || "Manual entry",
        refundedAmount,
        timestampMs: dateVal.getTime(),
      });

      // Refresh Android Home Screen Widgets
      try {
        await pushWidgetPayload();
      } catch {
        // Ignore widget refresh errors
      }

      setSaving(false);
      performCloseAnimation();
    } catch {
      setSaving(false);
      // On save error, keep edits intact and save button enabled
    }
  };

  const handleDelete = async () => {
    if (!transaction) return;

    setShowOverflowMenu(false);
    setLastDeletedTx(transaction);

    // 1. Remove from repository
    await transactionRepository.remove(transaction.id);

    // 2. Refresh widgets
    try {
      await pushWidgetPayload();
    } catch {
      // Ignore
    }

    // 3. Announce accessibility & show snackbar for 5s
    AccessibilityInfo.announceForAccessibility("Expense deleted, undo available");
    setShowSnackbar(true);
    setTimeout(() => {
      setShowSnackbar(false);
    }, 5000);

    performCloseAnimation();
  };

  const handleUndoDelete = async () => {
    if (!lastDeletedTx) return;

    // Re-insert exact same record
    await transactionRepository.upsert(lastDeletedTx);
    setLastDeletedTx(null);
    setShowSnackbar(false);

    try {
      await pushWidgetPayload();
    } catch {
      // Ignore
    }
  };

  const handleAddNewCategory = (name: string, icon: string, budget: number, color?: string) => {
    addCategory({ name, emoji: icon, monthlyBudget: budget, color });
    setShowAddCatModal(false);
  };

  // Formatting caption for date
  const formattedDate = useMemo(() => {
    const today = new Date();
    const isToday =
      dateVal.getDate() === today.getDate() &&
      dateVal.getMonth() === today.getMonth() &&
      dateVal.getFullYear() === today.getFullYear();

    const timeStr = dateVal.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    if (isToday) {
      return `Today, ${timeStr}`;
    }
    return `${dateVal.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${timeStr}`;
  }, [dateVal]);

  // Source caption text
  const sourceCaption = useMemo(() => {
    if (!transaction) return null;
    if (transaction.source === "quick-add" || transaction.source === "notification" || transaction.parsedSource) {
      return `From a ${appName} notification`;
    }
    if (transaction.source === "import" || transaction.importSessionId) {
      return "Imported";
    }
    return null;
  }, [transaction, appName]);

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const kbOffset = Platform.OS === "ios" ? keyboard.height.value : 0;
    return {
      transform: [{ translateY: sheetTranslateY.value }, { translateY: -kbOffset }],
    };
  });

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  if (!visible && !isMounted) return null;

  return (
    <>
      <Modal
        visible={isMounted}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={handleAttemptClose}
      >
        <View style={styles.modalOverlay}>
          {/* Dim Backdrop */}
          <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleAttemptClose} />
          </Animated.View>

          {/* Animated Sheet Container */}
          <Animated.View
            style={[
              styles.sheetContainer,
              { height: sheetHeight, maxHeight: sheetHeight },
              sheetAnimatedStyle,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            {/* Handle 36x4 */}
            <View style={styles.handleWrap}>
              <View style={styles.handle} />
            </View>

            {/* Top Bar 48px */}
            <View style={styles.topBar}>
              <Pressable
                onPress={handleAttemptClose}
                accessibilityLabel="Close"
                style={({ pressed }) => [styles.topBarBtn, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>

              <Text style={styles.topBarTitle}>Edit expense</Text>

              <Pressable
                onPress={() => setShowOverflowMenu((prev) => !prev)}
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
                  <Ionicons name="trash-outline" size={18} color="#D93025" />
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
                      { backgroundColor: withOpacity(selectedCategory.color, 0.13) },
                    ]}
                  >
                    <Ionicons
                      name={selectedCategory.emoji as any}
                      size={18}
                      color={selectedCategory.color}
                    />
                  </View>

                  <TextInput
                    style={[
                      styles.merchantInput,
                      merchantFocused && styles.inputFocused,
                    ]}
                    value={merchant}
                    onChangeText={setMerchant}
                    placeholder="Merchant"
                    placeholderTextColor={colors.textDisabled}
                    maxLength={22}
                    numberOfLines={1}
                    onFocus={() => setMerchantFocused(true)}
                    onBlur={() => setMerchantFocused(false)}
                    accessibilityLabel={`Merchant name, ${merchant}`}
                  />
                </View>

                {/* Editable Amount Input */}
                <View style={styles.amountRow}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <TextInput
                    style={[
                      styles.amountInput,
                      numericAmount <= 0 && styles.amountInputError,
                      amountFocused && styles.inputFocused,
                    ]}
                    value={amountText}
                    onChangeText={(val) => setAmountText(val.replace(/[^\d]/g, ""))}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textDisabled}
                    maxLength={7}
                    onFocus={() => setAmountFocused(true)}
                    onBlur={() => setAmountFocused(false)}
                    accessibilityLabel={`Amount, ${numericAmount} rupees`}
                  />
                </View>

                {/* Reserved Helper Height for Amount Error */}
                <View style={styles.helperWrap}>
                  {numericAmount <= 0 && (
                    <Text style={styles.amountErrorText}>Enter an amount</Text>
                  )}
                </View>

                {/* Date Pill + Source Caption */}
                <View style={styles.dateCaptionRow}>
                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    accessibilityLabel={`Date, ${formattedDate}`}
                    style={({ pressed }) => [styles.datePill, pressed && styles.pressed]}
                  >
                    <Ionicons name="calendar-outline" size={14} color="#202124" />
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
                  <Pressable
                    onPress={() => setRefundedAmount(0)}
                    style={styles.undoRefundBtn}
                  >
                    <Text style={styles.undoRefundText}>Undo refund</Text>
                  </Pressable>
                </View>
              )}

              {/* CATEGORY SECTION */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Category</Text>
                <View style={styles.wrappingChipsRow}>
                  {categories.map((cat) => {
                    const isSelected = selectedCatId === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setSelectedCatId(cat.id)}
                        accessibilityLabel={`Category ${cat.name}`}
                        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                        style={({ pressed }) => [
                          styles.categoryChip,
                          isSelected && styles.categoryChipSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        {isSelected && (
                          <Ionicons name="checkmark" size={16} color={colors.primary} />
                        )}
                        <Text
                          style={[
                            styles.categoryChipText,
                            isSelected && styles.categoryChipTextSelected,
                          ]}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}

                  {/* + New Category Chip */}
                  <Pressable
                    onPress={() => setShowAddCatModal(true)}
                    accessibilityLabel="Add new category"
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    style={({ pressed }) => [styles.newCategoryChip, pressed && styles.pressed]}
                  >
                    <Ionicons name="add" size={16} color={colors.primary} />
                    <Text style={styles.newCategoryChipText}>New</Text>
                  </Pressable>
                </View>
              </View>

              {/* CONDITIONAL MEMORY ROW (Only when category differs from saved) */}
              {categoryHasChanged && (
                <Animated.View
                  entering={reduceMotion ? undefined : FadeIn.duration(200)}
                  exiting={reduceMotion ? undefined : FadeOut.duration(150)}
                  style={styles.conditionalCard}
                >
                  <View style={styles.conditionalRow}>
                    <Text style={styles.conditionalText}>
                      Also use <Text style={styles.boldText}>{selectedCategory.name}</Text> for future payments to <Text style={styles.boldText}>{merchant.trim() || "merchant"}</Text>
                    </Text>
                    <Switch
                      value={alsoUseForFuture}
                      onValueChange={setAlsoUseForFuture}
                      trackColor={{ false: "#DADCE0", true: colors.primaryContainer }}
                      thumbColor={alsoUseForFuture ? colors.primary : "#FFFFFF"}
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
                        trackColor={{ false: "#DADCE0", true: colors.primaryContainer }}
                        thumbColor={alsoUpdatePast ? colors.primary : "#FFFFFF"}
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
                    {PAYMENT_METHODS.map((method) => {
                      const isSelected = paymentApp === method;
                      return (
                        <Pressable
                          key={method}
                          onPress={() => setPaymentApp(method)}
                          accessibilityLabel={`Payment method ${method}`}
                          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                          style={({ pressed }) => [
                            styles.categoryChip,
                            isSelected && styles.categoryChipSelected,
                            pressed && styles.pressed,
                          ]}
                        >
                          {isSelected && (
                            <Ionicons name="checkmark" size={16} color={colors.primary} />
                          )}
                          <Text
                            style={[
                              styles.categoryChipText,
                              isSelected && styles.categoryChipTextSelected,
                            ]}
                          >
                            {method}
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
                <Ionicons name="document-text-outline" size={20} color="#5F6368" />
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

            {/* FOOTER (Pinned at bottom, never scrolls away) */}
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
                android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && canSave && styles.pressed,
                ]}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Date Picker Modal */}
      <DatePickerModal
        visible={showDatePicker}
        initialDate={dateVal}
        onClose={() => setShowDatePicker(false)}
        onSelectDate={(newDate) => setDateVal(newDate)}
      />

      {/* Add Category Modal */}
      <AddCategoryModal
        visible={showAddCatModal}
        selectedIconName="pricetag"
        onClose={() => setShowAddCatModal(false)}
        onOpenIconPicker={() => {}}
        onSave={handleAddNewCategory}
      />

      {/* Discard Changes Alert Dialog */}
      <Modal
        visible={showDiscardAlert}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDiscardAlert(false)}
      >
        <View style={styles.alertBackdrop}>
          <View style={styles.alertDialog}>
            <Text style={styles.alertTitle}>Discard changes?</Text>
            <Text style={styles.alertBody}>
              Your edits to this expense have not been saved.
            </Text>
            <View style={styles.alertActions}>
              <Pressable
                onPress={() => setShowDiscardAlert(false)}
                style={styles.alertBtn}
              >
                <Text style={styles.alertKeepText}>Keep editing</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setShowDiscardAlert(false);
                  performCloseAnimation();
                }}
                style={styles.alertBtn}
              >
                <Text style={styles.alertDiscardText}>Discard</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Undo Snackbar */}
      {showSnackbar && (
        <View style={styles.snackbarContainer}>
          <Text style={styles.snackbarText}>Expense deleted</Text>
          <Pressable onPress={handleUndoDelete} style={styles.undoBtn}>
            <Text style={styles.undoBtnText}>Undo</Text>
          </Pressable>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.32)",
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
    backgroundColor: "#DADCE0",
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
    shadowColor: "#000",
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
    color: "#D93025",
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
    borderBottomColor: "#C4C7C5",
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
    color: "#5F6368",
  },
  amountInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 44,
    color: colors.textPrimary,
    minWidth: 60,
    borderBottomWidth: 1.5,
    borderBottomColor: "#C4C7C5",
    borderStyle: "dashed",
    paddingVertical: 2,
    textAlign: "center",
  },
  amountInputError: {
    borderBottomWidth: 2,
    borderBottomColor: "#D93025",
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
    color: "#D93025",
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
    backgroundColor: "#F1F3F4",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  datePillText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: "#202124",
  },
  sourceCaptionText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: "#5F6368",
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
    color: "#5F6368",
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
    borderColor: "#DADCE0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 160,
  },
  categoryChipSelected: {
    backgroundColor: "#E8F0FE",
    borderWidth: 0,
    paddingLeft: 10,
  },
  categoryChipText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: "#5F6368",
  },
  categoryChipTextSelected: {
    fontFamily: fontFamily.bodyMedium,
    color: "#1A73E8",
  },
  newCategoryChip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DADCE0",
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
    backgroundColor: "#F8F9FA",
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
    color: "#5F6368",
    flex: 1,
    marginRight: 10,
  },
  boldText: {
    fontFamily: fontFamily.bodyMedium,
    color: "#202124",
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
    backgroundColor: "transparent",
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: "#E8EAED",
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
    borderTopColor: "#E8EAED",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  saveButton: {
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: "#1A73E8",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: "#FFFFFF",
  },
  alertBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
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
    color: "#5F6368",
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
    color: "#1A73E8",
  },
  alertDiscardText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: "#D93025",
  },
  snackbarContainer: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: "#202124",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    zIndex: 99999,
  },
  snackbarText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: "#FFFFFF",
  },
  undoBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: "#8AB4F8",
  },
  pressed: {
    opacity: 0.88,
  },
});
