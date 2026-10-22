import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { MascotCharacter } from "@/components/mascot/MascotCharacter";
import { AmountText } from "@/components/ui/AmountText";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

export type DailyExpenseWidgetProps = {
  todayExpense: number;
  yesterdayExpense?: number;
  dailyBudget?: number;
  currencySymbol?: string;
  onPress?: () => void;
  style?: ViewStyle;
};

export function DailyExpenseWidget({
  todayExpense,
  yesterdayExpense = 0,
  dailyBudget = 2000,
  currencySymbol = "₹",
  onPress,
  style,
}: DailyExpenseWidgetProps) {
  // Calculate percentage vs yesterday
  const percentVsYesterday = useMemo(() => {
    if (!yesterdayExpense || yesterdayExpense <= 0) return 0;
    const diff = todayExpense - yesterdayExpense;
    return Math.round((diff / yesterdayExpense) * 100);
  }, [todayExpense, yesterdayExpense]);

  // Determine spending health status
  const isOverBudget = dailyBudget > 0 && todayExpense > dailyBudget;
  const isHealthyPace = !isOverBudget;

  // Mascot state based on spending
  const mascotState = isOverBudget ? "concerned" : "cheerful";

  // Dynamic human sentence explaining the spending status
  const humanSentence = useMemo(() => {
    if (isOverBudget) {
      const overBy = todayExpense - dailyBudget;
      return `Over today's target by ${currencySymbol}${overBy.toLocaleString("en-IN")}. Try a light finish.`;
    }
    if (todayExpense === 0) {
      return "Zero spends so far today. Great start!";
    }
    if (dailyBudget > 0) {
      const room = dailyBudget - todayExpense;
      return `Nice pace! You've got ${currencySymbol}${room.toLocaleString("en-IN")} room left today.`;
    }
    return "Nice pace. Keep an eye on your daily targets!";
  }, [todayExpense, dailyBudget, isOverBudget, currencySymbol]);

  const handlePress = () => {
    if (onPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      onPress();
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressedCard,
        style,
      ]}
      android_ripple={{ color: "rgba(26, 115, 232, 0.08)" }}
    >
      <View style={styles.contentRow}>
        {/* Left Information Column */}
        <View style={styles.leftCol}>
          <Text style={styles.eyebrowLabel}>TODAY'S SPENDING</Text>

          {/* Dominant Spending Amount */}
          <View style={styles.amountContainer}>
            <AmountText amount={todayExpense} size="display" color={colors.textPrimary} />
          </View>

          {/* Trend comparison pill */}
          {yesterdayExpense > 0 ? (
            <View
              style={[
                styles.trendPill,
                {
                  backgroundColor:
                    percentVsYesterday <= 0
                      ? withOpacity(colors.positive, 0.12)
                      : withOpacity(colors.negative, 0.12),
                },
              ]}
            >
              <Ionicons
                name={percentVsYesterday <= 0 ? "trending-down" : "trending-up"}
                size={13}
                color={percentVsYesterday <= 0 ? colors.positive : colors.negative}
              />
              <Text
                style={[
                  styles.trendText,
                  { color: percentVsYesterday <= 0 ? colors.positive : colors.negative },
                ]}
              >
                {percentVsYesterday <= 0
                  ? `↓ ${Math.abs(percentVsYesterday)}% vs yesterday`
                  : `↑ ${percentVsYesterday}% vs yesterday`}
              </Text>
            </View>
          ) : (
            <View style={styles.trendPillNeutral}>
              <Text style={styles.trendTextNeutral}>Daily target {currencySymbol}{dailyBudget.toLocaleString("en-IN")}</Text>
            </View>
          )}

          {/* Human contextual sentence */}
          <Text style={styles.humanSentence} numberOfLines={2}>
            {humanSentence}
          </Text>
        </View>

        {/* Right Column: Character Mascot */}
        <View style={styles.rightCol}>
          <MascotCharacter state={mascotState} size={110} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface, // #FFFFFF Surface Card
    borderRadius: radius["2xl"], // 28px Material 3 Card Radius
    borderWidth: 1,
    borderColor: colors.borderSubtle, // #DADCE0
    padding: spacing.lg, // 20px padding
    shadowColor: "#182338",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    overflow: "hidden",
  },
  pressedCard: {
    transform: [{ scale: 0.985 }],
    opacity: 0.94,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftCol: {
    flex: 1,
    paddingRight: spacing.sm,
    gap: 6,
  },
  rightCol: {
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },
  eyebrowLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  amountContainer: {
    marginVertical: 2,
  },
  trendPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  trendText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
  },
  trendPillNeutral: {
    alignSelf: "flex-start",
    backgroundColor: colors.bgBase,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  trendTextNeutral: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  humanSentence: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
