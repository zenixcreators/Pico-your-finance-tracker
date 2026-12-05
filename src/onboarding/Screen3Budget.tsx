import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  useReducedMotion,
  Easing,
  cancelAnimation,
  interpolateColor,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { parseCategoryBudget } from "@/utils/categoryValidation";
import { OnboardingRing } from "./OnboardingRing";
import { AnimatedCounter } from "./AnimatedCounter";

type Screen3BudgetProps = {
  budgetString: string;
  setBudgetString: (val: string) => void;
  onNext: () => void;
  onSkipBudget: () => void;
  replayTrigger?: number;
};

const QUICK_BUDGET_CHIPS = [5000, 9000, 15000, 25000];

export function Screen3Budget({
  budgetString,
  setBudgetString,
  onNext,
  onSkipBudget,
  replayTrigger = 0,
}: Screen3BudgetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const { rawDigits, numericBudget } = useMemo(() => {
    return parseCategoryBudget(budgetString);
  }, [budgetString]);

  const isEmpty = numericBudget <= 0;
  const budgetVal = isEmpty ? 9000 : numericBudget;

  // Ring & Counter Animations
  const ringProgress = useSharedValue(reduceMotion ? 0.82 : 0);
  const ringColorValue = useSharedValue(0); // 0 = blue, 1 = amber
  const animatedSpent = useSharedValue(reduceMotion ? Math.round(budgetVal * 0.82) : 0);

  const warnCalloutOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const warnCalloutY = useSharedValue(reduceMotion ? 0 : 8);
  const bellRotation = useSharedValue(0);

  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  const strokeColorShared = useSharedValue(reduceMotion ? "#F9AB00" : "#1A73E8");

  useEffect(() => {
    if (reduceMotion) {
      ringProgress.value = 0.82;
      strokeColorShared.value = "#F9AB00";
      animatedSpent.value = Math.round(budgetVal * 0.82);
      warnCalloutOpacity.value = 1;
      warnCalloutY.value = 0;
      return;
    }

    // Sequence start
    ringProgress.value = 0;
    strokeColorShared.value = "#1A73E8";
    animatedSpent.value = 0;
    warnCalloutOpacity.value = 0;
    warnCalloutY.value = 8;
    bellRotation.value = 0;

    // t=400ms: fills to 35% (900ms) with amount 0 -> 35% B
    ringProgress.value = withDelay(400, withTiming(0.35, { duration: 900, easing: customEasing }));
    animatedSpent.value = withDelay(
      400,
      withTiming(Math.round(budgetVal * 0.35), { duration: 900, easing: customEasing })
    );

    // t=1700ms: fills to 82% (900ms), stroke color blue -> amber, amount -> 82% B
    ringProgress.value = withDelay(1700, withTiming(0.82, { duration: 900, easing: customEasing }));
    animatedSpent.value = withDelay(
      1700,
      withTiming(Math.round(budgetVal * 0.82), { duration: 900, easing: customEasing })
    );

    // Color transition at 1700ms
    strokeColorShared.value = withDelay(1700, withTiming("#F9AB00", { duration: 900, easing: customEasing }));

    // t=2800ms: Callout text fades in and rises 8px + bell wiggles
    warnCalloutOpacity.value = withDelay(2800, withTiming(1, { duration: 400, easing: customEasing }));
    warnCalloutY.value = withDelay(2800, withTiming(0, { duration: 400, easing: customEasing }));

    bellRotation.value = withDelay(
      2800,
      withSequence(
        withTiming(-14, { duration: 200, easing: customEasing }),
        withTiming(12, { duration: 200, easing: customEasing }),
        withTiming(-8, { duration: 150, easing: customEasing }),
        withTiming(0, { duration: 150, easing: customEasing })
      )
    );

    return () => {
      cancelAnimation(ringProgress);
      cancelAnimation(animatedSpent);
      cancelAnimation(strokeColorShared);
      cancelAnimation(warnCalloutOpacity);
      cancelAnimation(warnCalloutY);
      cancelAnimation(bellRotation);
    };
  }, [replayTrigger]);

  // When user updates budget live, sync animatedSpent if sequence is done
  useEffect(() => {
    if (isEmpty || reduceMotion || ringProgress.value >= 0.8) {
      animatedSpent.value = Math.round(budgetVal * 0.82);
    }
  }, [budgetVal]);

  const ringSize = windowHeight < 680 ? 120 : 132;
  const remLeft = Math.max(0, budgetVal - Math.round(budgetVal * 0.82));

  const warnCalloutStyle = useAnimatedStyle(() => ({
    opacity: warnCalloutOpacity.value,
    transform: [{ translateY: warnCalloutY.value }],
  }));

  const bellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${bellRotation.value}deg` }],
  }));

  const handleChipPress = (amount: number) => {
    Haptics.selectionAsync().catch(() => undefined);
    setBudgetString(String(amount));
  };

  return (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* HERO CONTAINER */}
      <View style={styles.heroCard}>
        <View style={styles.circleTopRight} accessible={false} />
        <View style={styles.circleBottomLeft} accessible={false} />

        {isEmpty && (
          <View style={styles.examplePill}>
            <Text style={styles.examplePillText}>Example</Text>
          </View>
        )}

        <View style={styles.heroContent}>
          {/* 132px SVG Ring */}
          <View style={styles.ringCenterWrap}>
            <OnboardingRing
              size={ringSize}
              strokeWidth={4}
              progress={ringProgress}
              strokeColor={strokeColorShared}
              trackColor="rgba(26, 115, 232, 0.18)"
            />

            <View style={styles.ringInnerMeta}>
              <Text style={styles.ringSpentLabel}>Spent</Text>
              <AnimatedCounter value={animatedSpent} style={styles.ringAmountText} />
              <Text style={styles.ringTotalLabel}>
                {isEmpty ? "of your budget" : `of ₹${budgetVal.toLocaleString("en-IN")}`}
              </Text>
            </View>
          </View>

          {/* Legend Row */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: "#1A73E8" }]} />
              <Text style={styles.legendText}>Under 80%</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: "#F9AB00" }]} />
              <Text style={styles.legendText}>80%+</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: "#D93025" }]} />
              <Text style={styles.legendText}>Over</Text>
            </View>
          </View>

          {/* Warning Callout Pill */}
          <Animated.View style={[styles.warnCallout, warnCalloutStyle]}>
            <Text style={styles.warnHeadline}>
              82% used. ₹{remLeft.toLocaleString("en-IN")} left
            </Text>
            <View style={styles.warnPillRow}>
              <Animated.View style={bellStyle}>
                <Ionicons name="notifications-outline" size={14} color="#B06000" />
              </Animated.View>
              <Text style={styles.warnPillText}>You are warned before you hit the limit</Text>
            </View>
          </Animated.View>
        </View>
      </View>

      {/* TEXT BLOCK */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>Set a monthly budget</Text>
        <Text style={styles.body}>
          Your rings fill as you spend. You can change this anytime in Settings.
        </Text>
      </View>

      {/* FORM INPUT AREA */}
      <View style={styles.formGroup}>
        {/* 48px Pill Input */}
        <View style={styles.budgetPillRow}>
          <Text style={styles.currencyPrefix}>₹</Text>
          <TextInput
            style={styles.budgetInput}
            value={rawDigits}
            onChangeText={setBudgetString}
            placeholder="Monthly budget"
            placeholderTextColor={colors.textDisabled}
            keyboardType="number-pad"
            maxLength={7}
          />
        </View>

        {/* Quick Chips */}
        <View style={styles.chipsRow}>
          {QUICK_BUDGET_CHIPS.map((chipVal) => {
            const isSelected = numericBudget === chipVal;
            return (
              <Pressable
                key={chipVal}
                onPress={() => handleChipPress(chipVal)}
                style={[styles.chip, isSelected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  ₹{chipVal.toLocaleString("en-IN")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* FOOTER BUTTON AREA */}
      <View style={styles.footerSection}>
        <Pressable
          onPress={onNext}
          accessibilityLabel="Next step"
          android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        >
          <Text style={styles.primaryButtonText}>Next</Text>
        </Pressable>

        <Pressable
          onPress={onSkipBudget}
          accessibilityLabel="Set it later"
          style={styles.textButton}
        >
          <Text style={styles.textButtonText}>Set it later</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroCard: {
    flex: 1,
    minHeight: 240,
    marginTop: 14,
    marginBottom: 14,
    borderRadius: 28,
    backgroundColor: colors.primaryContainer,
    overflow: "hidden",
    position: "relative",
    padding: 16,
  },
  circleTopRight: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(26, 115, 232, 0.10)",
  },
  circleBottomLeft: {
    position: "absolute",
    bottom: -30,
    left: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(161, 66, 244, 0.08)",
  },
  examplePill: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    zIndex: 10,
  },
  examplePillText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: "#5F6368",
  },
  heroContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  ringCenterWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  ringInnerMeta: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  ringSpentLabel: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  ringAmountText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 20,
    color: colors.textPrimary,
  },
  ringTotalLabel: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  legendRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  warnCallout: {
    alignItems: "center",
    marginTop: 8,
  },
  warnHeadline: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  warnPillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  warnPillText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: "#B06000",
  },
  textBlock: {
    marginBottom: 14,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    fontWeight: "500",
    color: colors.textPrimary,
    lineHeight: 32,
    marginBottom: 6,
  },
  body: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  formGroup: {
    gap: 10,
    marginBottom: 16,
  },
  budgetPillRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 16,
  },
  currencyPrefix: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.primary,
    marginRight: 6,
  },
  budgetInput: {
    flex: 1,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chipSelected: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
  },
  footerSection: {
    paddingBottom: spacing.xs,
    gap: 8,
  },
  primaryButton: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.white,
  },
  textButton: {
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  textButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.88,
  },
});
