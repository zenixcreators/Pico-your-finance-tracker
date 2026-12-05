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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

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
  const insets = useSafeAreaInsets();
  const { categories, settings } = useMoneyStore();
  const currencySymbol = settings?.currency || "₹";

  // Form States
  const [amountText, setAmountText] = useState("");
  const [merchant, setMerchant] = useState("");
  const [paymentApp, setPaymentApp] = useState("Cash");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [rememberMerchant, setRememberMerchant] = useState(true);
  const [refundedAmount, setRefundedAmount] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [merchantFocused, setMerchantFocused] = useState(false);

  // Sync Form State whenever modal opens or transaction changes
  useEffect(() => {
    if (visible) {
      setAmountText(transaction?.amount ? String(transaction.amount) : "");
      setMerchant(transaction?.merchant ?? "");
      setPaymentApp(transaction?.paymentApp ?? "Cash");
      setSelectedCategoryId(transaction?.categoryId ?? categories[0]?.id ?? "");
      setRefundedAmount(transaction?.refundedAmount ?? 0);
      setSaving(false);
      setMerchantFocused(false);
    }
  }, [visible, transaction, categories]);

  const requestClose = useCallback(() => {
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const amount = useMemo(() => parseAmount(amountText), [amountText]);
  const canSave =
    merchant.trim().length >= 2 &&
    !isNaN(amount) &&
    amount > 0 &&
    selectedCategoryId.length > 0 &&
    !saving;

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

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={requestClose}
    >
      <View style={styles.modalOverlay}>
        {/* Dim Backdrop Scrim */}
        <Pressable style={styles.backdrop} onPress={requestClose} />

        {/* Sheet Container */}
        <View
          style={[
            styles.sheetContainer,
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
            {/* Amount Display */}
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
                <SectionLabel>Store or person</SectionLabel>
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
                  Always use this category for this merchant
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
        </View>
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
    maxHeight: "88%",
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 8,
    position: "relative",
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
