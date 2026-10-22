import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
  Keyboard,
} from "react-native";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AmountDisplay } from "@/components/ui/AmountDisplay";
import { Chip } from "@/components/ui/Chip";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { useMoneyStore, Transaction } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { recordMerchantUsage } from "@/state/merchantMemory";

type NewPaymentModalProps = {
  visible: boolean;
  onClose: () => void;
  onSaveSuccess?: () => void;
};

const paymentApps = ["Cash", "UPI", "Card", "GPay", "PhonePe", "Paytm", "Cred"];

function parseAmount(value: string): number {
  const cleaned = value.replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  const normalized =
    firstDot === -1 ? cleaned : `${cleaned.slice(0, firstDot + 1)}${cleaned.slice(firstDot + 1).replace(/\./g, "")}`;
  return Number(normalized);
}

export function NewPaymentModal({
  visible,
  onClose,
  onSaveSuccess,
}: NewPaymentModalProps) {
  const { categories, settings, addTransaction } = useMoneyStore();
  const currencySymbol = settings?.currency || "₹";
  const sheetRef = useRef<BottomSheet>(null);

  const [amountText, setAmountText] = useState("");
  const [merchant, setMerchant] = useState("");
  const [paymentApp, setPaymentApp] = useState("UPI");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [merchantFocused, setMerchantFocused] = useState(false);

  const amount = parseAmount(amountText);
  const canSave = merchant.trim().length >= 2 && !isNaN(amount) && amount > 0 && selectedCategoryId.length > 0 && !saving;

  useEffect(() => {
    if (visible) {
      setAmountText("");
      setMerchant("");
      setNote("");
      setPaymentApp("UPI");
      setSelectedCategoryId(categories[0]?.id || "food");
      setSaving(false);
      sheetRef.current?.snapToIndex(0);
    } else {
      sheetRef.current?.close();
      Keyboard.dismiss();
    }
  }, [categories, visible]);

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }

    const cleanMerchant = merchant.trim();
    const reason = note.trim() || "Manual entry";

    addTransaction({
      amount,
      merchant: cleanMerchant,
      reason,
      categoryId: selectedCategoryId,
      paymentApp: paymentApp.trim(),
    });

    if (cleanMerchant && selectedCategoryId) {
      await recordMerchantUsage(cleanMerchant, selectedCategoryId, paymentApp.trim());
    }

    setTimeout(() => {
      setSaving(false);
      if (onSaveSuccess) onSaveSuccess();
      onClose();
    }, 150);
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.4}
      />
    ),
    []
  );

  if (!visible) return null;

  return (
    <BottomSheet
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      onClose={onClose}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.handle}
      style={{ zIndex: 9999 }}
    >
      <BottomSheetScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Modal Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.title}>New payment</Text>
            <Text style={styles.subtitle}>Add a transaction manually</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Amount Input */}
        <AmountDisplay
          value={amountText}
          onChangeText={setAmountText}
          currencySymbol={currencySymbol}
          autoFocus={visible}
        />

        {/* Form Sections */}
        <View style={styles.sectionsContainer}>
          {/* Merchant Field */}
          <View style={styles.section}>
            <SectionLabel>Merchant / Paid to</SectionLabel>
            <TextInput
              style={[
                styles.merchantInput,
                merchantFocused && styles.merchantInputFocused,
              ]}
              value={merchant}
              onChangeText={setMerchant}
              placeholder="e.g. Starbucks, Swiggy, Uber"
              placeholderTextColor={colors.textDisabled}
              onFocus={() => setMerchantFocused(true)}
              onBlur={() => setMerchantFocused(false)}
            />
          </View>

          {/* Category Chips */}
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

          {/* Payment Method Chips */}
          <View style={styles.section}>
            <SectionLabel>Payment method</SectionLabel>
            <View style={styles.chipsWrapRow}>
              {paymentApps.map((app) => (
                <Chip
                  key={app}
                  label={app}
                  selected={paymentApp === app}
                  onPress={() => setPaymentApp(app)}
                />
              ))}
            </View>
          </View>

          {/* Optional Note Field */}
          <View style={styles.section}>
            <SectionLabel>Note (optional)</SectionLabel>
            <TextInput
              style={styles.merchantInput}
              value={note}
              onChangeText={setNote}
              placeholder="Add details..."
              placeholderTextColor={colors.textDisabled}
            />
          </View>

          {/* Save Transaction Primary Button */}
          <View style={styles.buttonWrapper}>
            <PrimaryButton
              label={saving ? "Saving..." : "Save transaction"}
              onPress={handleSave}
              disabled={!canSave}
            />
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: colors.bgSurface, // #FFFFFF Cream/Off-white Material 3 Surface
    borderTopLeftRadius: radius["2xl"], // 28px Radius
    borderTopRightRadius: radius["2xl"],
  },
  handle: {
    backgroundColor: colors.borderSubtle,
    width: 36,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitleGroup: {
    gap: 2,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bgBase,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionsContainer: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.xs,
  },
  merchantInput: {
    backgroundColor: colors.bgBase,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md, // 16px radius
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: spacing.md,
  },
  merchantInputFocused: {
    borderColor: colors.primary, // #1A73E8 Google Blue active ring
    borderWidth: 2,
    backgroundColor: colors.bgSurface,
  },
  chipsWrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  buttonWrapper: {
    marginTop: spacing.sm,
  },
});
