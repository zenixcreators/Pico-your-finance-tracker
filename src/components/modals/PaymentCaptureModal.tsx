import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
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
} from "react-native-reanimated";

import { AmountDisplay } from "@/components/ui/AmountDisplay";
import { Chip } from "@/components/ui/Chip";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { recordMerchantUsage } from "@/state/merchantMemory";

type PaymentCaptureModalProps = {
  transaction?: {
    id?: string;
    amount: number;
    merchant: string;
    paymentApp: string;
    timestamp: Date | string;
    reason?: string;
    categoryId?: string;
    refundedAmount?: number;
  };
  visible: boolean;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onSave: (payload: {
    amount: number;
    merchant: string;
    reason: string;
    categoryId: string;
    paymentApp: string;
    refundedAmount?: number;
    timestamp?: string;
  }) => void;
};

const paymentApps = ["Cash", "UPI", "Card", "GPay", "PhonePe", "Paytm", "Cred"];

function getPaymentAppIcon(app: string): string {
  const name = app.toLowerCase();
  if (name.includes("cash")) return "cash-outline";
  if (name.includes("upi")) return "qr-code-outline";
  if (name.includes("card")) return "card-outline";
  if (name.includes("gpay")) return "wallet-outline";
  if (name.includes("phonepe")) return "flash-outline";
  if (name.includes("paytm")) return "phone-portrait-outline";
  if (name.includes("cred")) return "shield-checkmark-outline";
  return "card-outline";
}

function parseAmount(value: string): number {
  const cleaned = value.replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  const normalized =
    firstDot === -1
      ? cleaned
      : `${cleaned.slice(0, firstDot + 1)}${cleaned.slice(firstDot + 1).replace(/\./g, "")}`;
  return Number(normalized);
}

export function PaymentCaptureModal({
  transaction,
  visible,
  onClose,
  onSave,
  onDelete,
}: PaymentCaptureModalProps) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { categories, settings, transactions } = useMoneyStore();
  const currencySymbol = settings?.currency || "₹";

  const [isMounted, setIsMounted] = useState(visible);
  const [prevTransactionId, setPrevTransactionId] = useState<string | undefined>(transaction?.id);

  // Synchronous form prefill state initialization
  const [amountText, setAmountText] = useState(() =>
    transaction?.amount ? String(transaction.amount) : ""
  );
  const [merchant, setMerchant] = useState(() => transaction?.merchant ?? "");
  const [paymentApp, setPaymentApp] = useState(() => transaction?.paymentApp ?? "Cash");
  const [selectedCategoryId, setSelectedCategoryId] = useState(() =>
    transaction?.categoryId ?? categories[0]?.id ?? ""
  );
  const [rememberMerchant, setRememberMerchant] = useState(true);
  const [updatePastTransactions, setUpdatePastTransactions] = useState(false);
  const [refundedAmount, setRefundedAmount] = useState<number>(
    () => transaction?.refundedAmount ?? 0
  );
  const [saving, setSaving] = useState(false);
  const [merchantFocused, setMerchantFocused] = useState(false);

  // Synchronously update prefill state when transaction changes or modal opens
  if (visible && transaction?.id !== prevTransactionId) {
    setPrevTransactionId(transaction?.id);
    setAmountText(transaction?.amount ? String(transaction.amount) : "");
    setMerchant(transaction?.merchant ?? "");
    setPaymentApp(transaction?.paymentApp ?? "Cash");
    setSelectedCategoryId(transaction?.categoryId ?? categories[0]?.id ?? "");
    setRefundedAmount(transaction?.refundedAmount ?? 0);
    setUpdatePastTransactions(false);
  }

  // Single shared values for slide animation & backdrop opacity
  const sheetHeight = Math.round(screenHeight * 0.88);
  const sheetTranslateY = useSharedValue(visible ? 0 : sheetHeight);
  const backdropOpacity = useSharedValue(visible ? 0.4 : 0);

  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  // Keyboard offset animation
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
        backdropOpacity.value = 0.4;
      } else {
        sheetTranslateY.value = sheetHeight;
        backdropOpacity.value = 0;

        sheetTranslateY.value = withTiming(0, {
          duration: 280,
          easing: customEasing,
        });
        backdropOpacity.value = withTiming(0.4, {
          duration: 280,
          easing: customEasing,
        });
      }
    } else if (isMounted) {
      Keyboard.dismiss();
      if (reduceMotion) {
        sheetTranslateY.value = sheetHeight;
        backdropOpacity.value = 0;
        handleFinishClose();
      } else {
        backdropOpacity.value = withTiming(0, {
          duration: 220,
          easing: customEasing,
        });
        sheetTranslateY.value = withTiming(
          sheetHeight,
          {
            duration: 220,
            easing: customEasing,
          },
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

  const requestClose = useCallback(() => {
    Keyboard.dismiss();
    if (reduceMotion) {
      sheetTranslateY.value = sheetHeight;
      backdropOpacity.value = 0;
      handleFinishClose();
    } else {
      backdropOpacity.value = withTiming(0, {
        duration: 220,
        easing: customEasing,
      });
      sheetTranslateY.value = withTiming(
        sheetHeight,
        {
          duration: 220,
          easing: customEasing,
        },
        (finished) => {
          if (finished) {
            runOnJS(handleFinishClose)();
          }
        }
      );
    }
  }, [reduceMotion, sheetHeight, handleFinishClose]);

  const amount = useMemo(() => parseAmount(amountText), [amountText]);
  const canSave =
    merchant.trim().length >= 2 &&
    !isNaN(amount) &&
    amount > 0 &&
    selectedCategoryId.length > 0 &&
    !saving;

  const pastMatchingCount = useMemo(() => {
    const norm = merchant.trim().toLowerCase();
    if (!norm || !transaction?.id) return 0;
    return transactions.filter(
      (t) =>
        t.id !== transaction.id &&
        t.merchant.trim().toLowerCase() === norm &&
        t.categoryId !== selectedCategoryId
    ).length;
  }, [merchant, selectedCategoryId, transaction, transactions]);

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
        () => undefined
      );
    }
    const cleanMerchantName = merchant.trim();
    if (rememberMerchant && cleanMerchantName && selectedCategoryId) {
      await recordMerchantUsage(
        cleanMerchantName,
        selectedCategoryId,
        paymentApp.trim()
      );
    }

    const timestampIso = transaction?.timestamp
      ? transaction.timestamp instanceof Date
        ? transaction.timestamp.toISOString()
        : String(transaction.timestamp)
      : undefined;

    onSave({
      amount,
      merchant: cleanMerchantName,
      reason: transaction?.reason || "Manual entry",
      categoryId: selectedCategoryId,
      paymentApp: paymentApp.trim(),
      refundedAmount,
      timestamp: timestampIso,
    });

    setSaving(false);
    requestClose();
  };

  const handleDelete = () => {
    if (transaction?.id && onDelete) {
      onDelete(transaction.id);
      requestClose();
    }
  };

  // Reanimated Animated Styles
  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const kbOffset = Platform.OS === "ios" ? keyboard.height.value : 0;
    return {
      transform: [
        { translateY: sheetTranslateY.value },
        { translateY: -kbOffset },
      ],
    };
  });

  if (!visible && !isMounted) return null;

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <View style={styles.modalOverlay}>
        {/* Dim Backdrop Scrim */}
        <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={requestClose} />
        </Animated.View>

        {/* Animated Sheet Container */}
        <Animated.View
          style={[
            styles.sheetContainer,
            { height: sheetHeight, maxHeight: sheetHeight },
            sheetAnimatedStyle,
            { paddingBottom: Math.max(insets.bottom, 16) + 16 },
          ]}
        >
          {/* Top Indicator Handle */}
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {/* Header with Title and Top-Right Save Button */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {transaction?.id ? "Edit expense" : "Add expense"}
            </Text>

            <View style={styles.headerActions}>
              {transaction?.id && (
                <Pressable
                  onPress={handleDelete}
                  accessibilityLabel="Delete expense"
                  style={[styles.closeBtn, styles.deleteBtn]}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.negative} />
                </Pressable>
              )}

              <Pressable
                onPress={handleSave}
                disabled={!canSave}
                accessibilityLabel="Save expense"
                style={({ pressed }) => [
                  styles.headerSaveBtn,
                  !canSave && styles.headerSaveBtnDisabled,
                  pressed && canSave && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.headerSaveText,
                    !canSave && styles.headerSaveTextDisabled,
                  ]}
                >
                  Save
                </Text>
              </Pressable>

              <Pressable
                onPress={requestClose}
                accessibilityLabel="Close modal"
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>

          {/* Scrollable Sheet Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
            style={{ flexShrink: 1 }}
          >
            {/* Amount Display (autoFocus false on open to avoid keyboard mid-slide jump) */}
            <AmountDisplay
              value={amountText}
              onChangeText={setAmountText}
              currencySymbol={currencySymbol}
              autoFocus={false}
            />

            {refundedAmount > 0 && (
              <View style={styles.refundModalBanner}>
                <Ionicons name="arrow-undo-outline" size={16} color={colors.positive} />
                <Text style={styles.refundModalText}>
                  Refund applied: ₹{refundedAmount.toLocaleString("en-IN")}
                </Text>
                <Pressable
                  onPress={() => setRefundedAmount(0)}
                  style={styles.undoModalBtn}
                >
                  <Text style={styles.undoModalBtnText}>Undo refund</Text>
                </Pressable>
              </View>
            )}

            {/* Form Sections */}
            <View style={styles.sectionsContainer}>
              {/* Merchant Input */}
              <View style={styles.section}>
                <SectionLabel>Merchant</SectionLabel>
                <TextInput
                  style={[
                    styles.merchantInput,
                    merchantFocused && styles.merchantInputFocused,
                  ]}
                  value={merchant}
                  onChangeText={setMerchant}
                  placeholder="e.g. Starbucks"
                  placeholderTextColor={colors.textDisabled}
                  onFocus={() => setMerchantFocused(true)}
                  onBlur={() => setMerchantFocused(false)}
                />
              </View>

              {/* Payment Method */}
              <View style={styles.section}>
                <SectionLabel>Payment method</SectionLabel>
                <View style={styles.chipsWrapRow}>
                  {paymentApps.map((app) => (
                    <Chip
                      key={app}
                      label={app}
                      icon={getPaymentAppIcon(app)}
                      selected={paymentApp === app}
                      onPress={() => setPaymentApp(app)}
                    />
                  ))}
                </View>
              </View>

              {/* Category Selection */}
              <View style={styles.section}>
                <SectionLabel>Category</SectionLabel>
                <View style={styles.chipsWrapRow}>
                  {categories.map((cat) => (
                    <Chip
                      key={cat.id}
                      label={cat.name}
                      icon={cat.emoji}
                      selected={selectedCategoryId === cat.id}
                      onPress={() => setSelectedCategoryId(cat.id)}
                    />
                  ))}
                </View>
              </View>

              {/* Remember Merchant Toggle */}
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>
                  Remember category for this merchant
                </Text>
                <Switch
                  value={rememberMerchant}
                  onValueChange={setRememberMerchant}
                  trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                  thumbColor={rememberMerchant ? colors.primary : colors.white}
                />
              </View>
            </View>
          </ScrollView>

          {/* Edge-to-edge solid background extension for gesture bar */}
          <View style={styles.sheetBottomExtension} />
        </Animated.View>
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
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  sheetContainer: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 8,
    position: "relative",
  },
  sheetBottomExtension: {
    position: "absolute",
    bottom: -300,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: colors.bgSurface,
  },
  handleWrap: {
    alignItems: "center",
    paddingVertical: 6,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderSubtle,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  headerSaveBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerSaveBtnDisabled: {
    backgroundColor: "#DADCE0",
  },
  headerSaveText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.white,
  },
  headerSaveTextDisabled: {
    color: "#FFFFFF",
  },
  scrollContent: {
    paddingBottom: 24,
    gap: 16,
  },
  refundModalBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
    padding: 10,
    gap: 8,
  },
  refundModalText: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.positive,
  },
  undoModalBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoModalBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.primary,
  },
  sectionsContainer: {
    gap: 20,
  },
  section: {
    gap: 4,
  },
  merchantInput: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 16,
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.textPrimary,
  },
  merchantInputFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  chipsWrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  toggleLabel: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
    marginRight: 12,
  },
  pressed: {
    opacity: 0.88,
  },
});
