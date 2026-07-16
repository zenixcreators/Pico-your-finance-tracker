import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetBackdropProps, BottomSheetView } from "@gorhom/bottom-sheet";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { AmountText } from "@/components/ui/AmountText";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { GradientButton } from "@/components/ui/GradientButton";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type PaymentCaptureModalProps = {
  transaction?: {
    id?: string;
    amount: number;
    merchant: string;
    paymentApp: string;
    timestamp: Date;
    reason?: string;
    categoryId?: string;
  };
  visible: boolean;
  onClose: () => void;
  onSave: (payload: {
    amount: number;
    merchant: string;
    reason: string;
    categoryId: string;
    paymentApp: string;
  }) => void;
};

function placeholderForNow(date: Date): string {
  const hour = date.getHours();

  if (hour < 12) {
    return "Breakfast? Coffee?";
  }

  if (hour < 17) {
    return "Lunch? Groceries?";
  }

  return "Dinner? Entertainment?";
}

function BlurBackdrop({ style }: BottomSheetBackdropProps) {
  return (
    <View style={style}>
      <BlurView intensity={64} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} />
    </View>
  );
}

export function PaymentCaptureModal({ transaction, visible, onClose, onSave }: PaymentCaptureModalProps) {
  const { categories } = useMoneyStore();
  const sheetRef = useRef<BottomSheet>(null);
  const inputRef = useRef<TextInput>(null);
  const [amountText, setAmountText] = useState("");
  const [merchant, setMerchant] = useState("");
  const [paymentApp, setPaymentApp] = useState("GPay");
  const [reason, setReason] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const checkScale = useSharedValue(0);
  const snapPoints = useMemo(() => ["82%"], []);
  const placeholder = useMemo(() => placeholderForNow(new Date()), []);
  const amount = useMemo(() => {
    const sanitized = amountText.replace(/,/g, ".");
    return Number(sanitized);
  }, [amountText]);
  const canSave =
    reason.trim().length >= 3 && merchant.trim().length >= 2 && !isNaN(amount) && amount > 0 && selectedCategoryId.length > 0 && !saving;

  useEffect(() => {
    if (visible) {
      setAmountText(transaction?.amount ? String(transaction.amount) : "");
      setMerchant(transaction?.merchant ?? "");
      setPaymentApp(transaction?.paymentApp ?? "GPay");
      setReason(transaction?.reason ?? "");
      setSelectedCategoryId(transaction?.categoryId ?? categories[0]?.id ?? "");
      sheetRef.current?.snapToIndex(0);
      const focusTimer = setTimeout(() => inputRef.current?.focus(), 280);

      return () => clearTimeout(focusTimer);
    }

    sheetRef.current?.close();
    Keyboard.dismiss();
    return undefined;
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setAmountText("");
      setMerchant("");
      setPaymentApp("GPay");
      setReason("");
      setSelectedCategoryId("");
      setSaving(false);
      checkScale.value = 0;
    }
  }, [checkScale, visible]);

  const handleTagPress = (categoryId: string, name: string) => {
    setSelectedCategoryId(categoryId);
    setReason((current) => (current.trim().length > 0 ? current : name));
  };

  const handleSave = async () => {
    if (!canSave) {
      return;
    }

    setSaving(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave({
      amount,
      merchant: merchant.trim(),
      reason: reason.trim(),
      categoryId: selectedCategoryId,
      paymentApp: paymentApp.trim() || "Manual"
    });
    checkScale.value = withSequence(withTiming(1, { duration: 180 }), withTiming(1, { duration: 420 }));
    setTimeout(() => {
      sheetRef.current?.close();
      onClose();
    }, 600);
  };

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const checkStyle = useAnimatedStyle(() => ({
    opacity: checkScale.value,
    transform: [{ scale: 0.72 + checkScale.value * 0.28 }]
  }));

  const payment = transaction ?? {
    amount,
    merchant: merchant.trim() || "New payment",
    paymentApp: paymentApp.trim() || "Manual",
    timestamp: new Date()
  };

  if (!visible) {
    return null;
  }

  return (
    <BottomSheet
      backdropComponent={BlurBackdrop}
      backgroundStyle={styles.sheetBackground}
      enablePanDownToClose
      handleIndicatorStyle={styles.handle}
      index={0}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      onClose={handleClose}
      ref={sheetRef}
      snapPoints={snapPoints}
    >
      <BottomSheetView style={styles.content}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.appGroup}>
              <View style={styles.appIcon}>
                <Ionicons color={colors.textPrimary} name="card" size={18} />
              </View>
              <TextInput
                accessibilityLabel="Payment app"
                onChangeText={setPaymentApp}
                placeholder="Payment app"
                placeholderTextColor={colors.textDisabled}
                style={styles.inlineInput}
                value={paymentApp}
              />
            </View>
            <Text style={styles.timestamp}>
              {payment.timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </Text>
          </View>
          <AmountText amount={amount > 0 ? amount : payment.amount} size="large" />
          <View style={styles.summaryInputs}>
            <TextInput
              accessibilityLabel="Payment amount"
              keyboardType="numeric"
              onChangeText={setAmountText}
              placeholder="Amount"
              placeholderTextColor={colors.textDisabled}
              style={styles.summaryInput}
              value={amountText}
            />
            <TextInput
              accessibilityLabel="Merchant name"
              onChangeText={setMerchant}
              placeholder="Merchant"
              placeholderTextColor={colors.textDisabled}
              style={styles.summaryInput}
              value={merchant}
            />
          </View>
          <View style={styles.badge}>
            <View style={styles.redDot} />
            <Text style={styles.badgeText}>{transaction?.id ? "Editing transaction" : "Manual capture"}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>What was this for?</Text>
            <View style={styles.redDot} />
          </View>
          <TextInput
            accessibilityLabel="Reason for payment"
            maxLength={120}
            multiline
            numberOfLines={3}
            onChangeText={setReason}
            placeholder={placeholder}
            placeholderTextColor={colors.textDisabled}
            ref={inputRef}
            style={[styles.input, reason.length > 0 && styles.inputActive]}
            textAlignVertical="top"
            value={reason}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tags}
          keyboardShouldPersistTaps="handled"
        >
          {categories.map((category) => (
            <CategoryBadge
              key={category.id}
              label={category.name}
              onPress={() => handleTagPress(category.id, category.name)}
              selected={selectedCategoryId === category.id}
            />
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <Pressable
            accessibilityLabel="Skip saving payment reason"
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
          <GradientButton
            accessibilityLabel="Save payment reason"
            disabled={!canSave}
            label="Save"
            loading={saving}
            onPress={handleSave}
            style={styles.saveButton}
          />
          <Animated.View pointerEvents="none" style={[styles.check, checkStyle]}>
            <Ionicons color={colors.white} name="checkmark" size={22} />
          </Animated.View>
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  backdropOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay
  },
  sheetBackground: {
    backgroundColor: colors.bgBase,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 24
  },
  handle: {
    backgroundColor: colors.textDisabled,
    height: 4,
    width: 44
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm
  },
  summaryCard: {
    backgroundColor: colors.bgBase,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.lg
  },
  summaryHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  appGroup: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs
  },
  appIcon: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.full,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  appName: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  inlineInput: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0,
    minWidth: 72,
    padding: 0
  },
  timestamp: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  merchant: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    letterSpacing: 0
  },
  summaryInputs: {
    flexDirection: "row",
    gap: spacing.xs
  },
  summaryInput: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    minHeight: 44,
    paddingHorizontal: spacing.sm
  },
  badge: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs
  },
  redDot: {
    backgroundColor: "#FF0000",
    borderRadius: 2,
    height: 4,
    width: 4
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  badgeText: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.caption,
    letterSpacing: 0
  },
  divider: {
    backgroundColor: colors.borderSubtle,
    height: 1
  },
  fieldGroup: {
    gap: spacing.xs
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    letterSpacing: 0
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    maxHeight: 112,
    minHeight: 92,
    padding: spacing.md
  },
  inputActive: {
    borderColor: colors.borderActive
  },
  tags: {
    gap: spacing.xs,
    paddingRight: spacing.xl
  },
  actions: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingTop: spacing.xs
  },
  skipButton: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: spacing.md
  },
  pressed: {
    opacity: 0.78
  },
  skipText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  saveButton: {
    flex: 1
  },
  check: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    height: 40,
    justifyContent: "center",
    position: "absolute",
    right: spacing.md,
    width: 40
  }
});
