import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useReducedMotion,
  cancelAnimation,
} from "react-native-reanimated";

import { useMoneyStore } from "@/state/MoneyStore";
import { transactionRepository } from "@/state/transactionRepository";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import { getTopWidgetCategories } from "@/widgets/topCategories";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

export type QuickAddWidgetProps = {
  onOpenHistory?: () => void;
  onOpenMoreCategories?: () => void;
  style?: ViewStyle;
};

export function QuickAddWidget({
  onOpenHistory,
  onOpenMoreCategories,
  style,
}: QuickAddWidgetProps) {
  const reduceMotion = useReducedMotion();
  const { transactions, categories, settings } = useMoneyStore();

  const [digits, setDigits] = useState<string>("");
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Compute top 5 categories by 30-day transaction count
  const topCategories = useMemo(() => {
    return getTopWidgetCategories(transactions, categories, 5);
  }, [transactions, categories]);

  // Set default selected category to last-used category (or first top category)
  useEffect(() => {
    if (!selectedCatId && topCategories.length > 0) {
      setSelectedCatId(topCategories[0].id);
    }
  }, [topCategories, selectedCatId]);

  // Selected Category Object
  const selectedCategory = useMemo(() => {
    return (categories || []).find((c) => c.id === selectedCatId) || categories[0];
  }, [categories, selectedCatId]);

  // Cursor blink animation
  const cursorOpacity = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) {
      cursorOpacity.value = 1;
      return;
    }
    cursorOpacity.value = withRepeat(
      withTiming(0, { duration: 500 }),
      -1,
      true
    );
    return () => {
      cancelAnimation(cursorOpacity);
    };
  }, [reduceMotion]);

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }));

  const numericAmount = parseInt(digits, 10) || 0;
  const showMoreTile = (categories || []).length > 6;

  const handleClear = () => {
    Haptics.selectionAsync().catch(() => undefined);
    setDigits("");
  };

  const handleSave = async () => {
    if (numericAmount <= 0 || !selectedCategory) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    const categoryName = selectedCategory.name;

    // 1. Write through single repository
    const nowIso = new Date().toISOString();
    const newTx = {
      id: "tx_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      amount: numericAmount,
      merchant: categoryName,
      reason: categoryName,
      categoryId: selectedCategory.id,
      paymentApp: "Quick Add",
      type: "expense" as const,
      status: "confirmed" as const,
      source: "quick-add",
      timestamp: nowIso,
      updatedAt: nowIso,
    };

    await transactionRepository.upsert(newTx);

    // 2. Clear amount & show success message
    const formattedAmount = "₹" + numericAmount.toLocaleString("en-IN");
    setDigits("");
    setSaveSuccessMsg(`Saved ${formattedAmount} to ${categoryName}`);

    // 3. Clear message after 2 seconds
    setTimeout(() => {
      setSaveSuccessMsg(null);
    }, 2000);

    // 4. Refresh Android Home Screen Widget
    try {
      await pushWidgetPayload();
    } catch {
      // Ignore widget push errors
    }
  };

  return (
    <View style={[styles.card, style]}>
      {/* Title Row: "Add a quick expense" & History Clock Button */}
      <View style={styles.titleRow}>
        <Text style={styles.cardTitle}>Add a quick expense</Text>
        <Pressable
          onPress={onOpenHistory}
          accessibilityLabel="Open transaction history"
          android_ripple={{ color: "rgba(26, 115, 232, 0.12)" }}
          style={({ pressed }) => [styles.historyBtn, pressed && styles.pressed]}
        >
          <Ionicons name="time-outline" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Amount Input Pill */}
      <View style={styles.amountPill}>
        <Text style={styles.currencySymbol}>₹</Text>

        <View style={styles.amountValueWrap}>
          <Text style={styles.amountText}>
            {numericAmount > 0 ? numericAmount.toLocaleString("en-IN") : "250"}
          </Text>
          <Animated.View style={[styles.cursorLine, cursorStyle]} />
        </View>

        {digits.length > 0 && (
          <Pressable
            onPress={handleClear}
            accessibilityLabel="Clear amount"
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close-circle" size={22} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Inline Success Message or Category Tile Row */}
      {saveSuccessMsg ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color="#188038" />
          <Text style={styles.successText}>{saveSuccessMsg}</Text>
        </View>
      ) : (
        <View style={styles.tilesRow}>
          {topCategories.map((item) => {
            const isSelected = selectedCatId === item.id;
            const tileBg = withOpacity(item.color, 0.13);

            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setSelectedCatId(item.id);
                }}
                android_ripple={{ color: "rgba(26, 115, 232, 0.12)" }}
                style={({ pressed }) => [
                  styles.categoryTile,
                  { backgroundColor: tileBg },
                  isSelected && styles.categoryTileSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name={item.emoji as any} size={20} color={item.color} />
                <Text
                  style={styles.categoryName}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.name}
                </Text>
              </Pressable>
            );
          })}

          {/* More Tile */}
          {showMoreTile && (
            <Pressable
              onPress={onOpenMoreCategories}
              accessibilityLabel="More categories"
              android_ripple={{ color: "rgba(26, 115, 232, 0.12)" }}
              style={({ pressed }) => [
                styles.categoryTile,
                styles.moreTile,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
              <Text style={styles.moreName}>More</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Save Expense Button */}
      <Pressable
        onPress={handleSave}
        accessibilityLabel="Save expense"
        android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
        style={({ pressed }) => [
          styles.saveButton,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="paper-plane" size={18} color={colors.white} />
        <Text style={styles.saveButtonText}>Save Expense</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: 28,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 18,
    color: colors.textPrimary,
  },
  historyBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgBase,
    alignItems: "center",
    justifyContent: "center",
  },
  amountPill: {
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.bgBase,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  currencySymbol: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 22,
    color: colors.textSecondary,
    marginRight: 8,
  },
  amountValueWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  amountText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 28,
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  cursorLine: {
    width: 2,
    height: 26,
    backgroundColor: colors.primary,
    marginLeft: 2,
  },
  clearBtn: {
    padding: 4,
  },
  tilesRow: {
    flexDirection: "row",
    gap: 8,
  },
  categoryTile: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  categoryTileSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  moreTile: {
    backgroundColor: "#F1F3F4",
  },
  categoryName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.textPrimary,
  },
  moreName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  successBanner: {
    height: 56,
    backgroundColor: "#E6F4EA",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  successText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: "#188038",
  },
  saveButton: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.88,
  },
});
