import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  useReducedMotion,
  Easing,
  cancelAnimation,
} from "react-native-reanimated";

import { SetPinModal } from "@/components/modals/SetPinModal";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { OnboardingRing } from "./OnboardingRing";
import { AnimatedCounter } from "./AnimatedCounter";

type Screen5ReadyProps = {
  isAutoCaptureOn: boolean;
  budgetVal: number;
  onGoHome: () => void;
  onAddFirstExpense: () => void;
  replayTrigger?: number;
};

export function Screen5Ready({
  isAutoCaptureOn,
  budgetVal,
  onGoHome,
  onAddFirstExpense,
  replayTrigger = 0,
}: Screen5ReadyProps) {
  const [showSetPin, setShowSetPin] = useState(false);
  const reduceMotion = useReducedMotion();

  const hasBudget = budgetVal > 0;
  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  // Ring & Counter Animations for Budget Hero
  const ringProgress = useSharedValue(reduceMotion ? 1 : 0);
  const animatedBudget = useSharedValue(reduceMotion ? budgetVal : 0);
  const subtextOpacity = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!hasBudget) return;

    if (reduceMotion) {
      ringProgress.value = 1;
      animatedBudget.value = budgetVal;
      subtextOpacity.value = 1;
      return;
    }

    ringProgress.value = 0;
    animatedBudget.value = 0;
    subtextOpacity.value = 0;

    // t=400ms: ring fills 0 to 100% over 1200ms
    ringProgress.value = withDelay(400, withTiming(1.0, { duration: 1200, easing: customEasing }));
    animatedBudget.value = withDelay(
      400,
      withTiming(budgetVal, { duration: 1200, easing: customEasing })
    );

    // t=1800ms: fade in subtext
    subtextOpacity.value = withDelay(1800, withTiming(1.0, { duration: 400, easing: customEasing }));

    return () => {
      cancelAnimation(ringProgress);
      cancelAnimation(animatedBudget);
      cancelAnimation(subtextOpacity);
    };
  }, [hasBudget, budgetVal, replayTrigger]);

  const budgetDisplay = hasBudget ? `₹${budgetVal.toLocaleString("en-IN")}` : "Not set";
  const subtextStyle = useAnimatedStyle(() => ({ opacity: subtextOpacity.value }));

  return (
    <View style={styles.container}>
      {/* HERO CONTAINER */}
      <View style={styles.heroCard}>
        <View style={styles.circleTopRight} accessible={false} />
        <View style={styles.circleBottomLeft} accessible={false} />

        <View style={styles.heroContent}>
          {hasBudget ? (
            <View style={styles.budgetHeroWrap}>
              <View style={styles.ringWrap}>
                <OnboardingRing
                  size={160}
                  strokeWidth={4}
                  progress={ringProgress}
                  strokeColor="#188038"
                  trackColor="rgba(24, 128, 56, 0.16)"
                />
                <View style={styles.ringInner}>
                  <Text style={styles.ringSubLabel}>Left to spend</Text>
                  <AnimatedCounter value={animatedBudget} style={styles.ringAmountText} />
                  <Text style={styles.ringSubLabel}>this month</Text>
                </View>
              </View>

              <Animated.Text style={[styles.ringSubText, subtextStyle]}>
                Stay under it, and what is left is yours.
              </Animated.Text>
            </View>
          ) : (
            <View style={styles.noBudgetHeroWrap}>
              <View style={styles.checkCircle64}>
                <Ionicons name="checkmark" size={34} color="#188038" />
              </View>
              <Text style={styles.noBudgetText}>Everything is ready</Text>
            </View>
          )}
        </View>
      </View>

      {/* TEXT BLOCK */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>You're set</Text>
        <Text style={styles.body}>Change any of this later in Settings.</Text>
      </View>

      {/* SUMMARY CARD */}
      <View style={styles.summaryCard}>
        {/* Row 1: Automatic Capture */}
        <View style={styles.rowItem}>
          <View style={styles.rowLeft}>
            <Ionicons name="notifications-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.rowLabel}>Automatic capture</Text>
          </View>
          <View
            style={[
              styles.statusChip,
              isAutoCaptureOn ? styles.chipOn : styles.chipOff,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                isAutoCaptureOn ? styles.chipTextOn : styles.chipTextOff,
              ]}
            >
              {isAutoCaptureOn ? "On" : "Off"}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Row 2: Monthly Budget */}
        <View style={styles.rowItem}>
          <View style={styles.rowLeft}>
            <Ionicons name="wallet-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.rowLabel}>Monthly budget</Text>
          </View>
          <Text style={styles.rowValue}>{budgetDisplay}</Text>
        </View>

        <View style={styles.divider} />

        {/* Row 3: App Lock */}
        <View style={styles.rowItem}>
          <View style={styles.rowLeft}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.rowLabel}>App lock</Text>
          </View>
          <Pressable
            onPress={() => setShowSetPin(true)}
            accessibilityLabel="Set up App lock PIN"
            style={({ pressed }) => [styles.setUpBtn, pressed && styles.pressed]}
          >
            <Text style={styles.setUpBtnText}>Set up</Text>
          </Pressable>
        </View>
      </View>

      {/* FOOTER BUTTON AREA */}
      <View style={styles.footerSection}>
        <Pressable
          onPress={onGoHome}
          accessibilityLabel="Go to Home"
          android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        >
          <Text style={styles.primaryButtonText}>Go to Home</Text>
        </Pressable>

        <Pressable
          onPress={onAddFirstExpense}
          accessibilityLabel="Add my first expense"
          style={styles.textButton}
        >
          <Text style={styles.textButtonText}>Add my first expense</Text>
        </Pressable>
      </View>

      <SetPinModal
        visible={showSetPin}
        onClose={() => setShowSetPin(false)}
        onSuccess={() => setShowSetPin(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  heroContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  budgetHeroWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  ringWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  ringInner: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  ringSubLabel: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  ringAmountText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 26,
    color: colors.textPrimary,
  },
  ringSubText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
    marginTop: 12,
    textAlign: "center",
  },
  noBudgetHeroWrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  checkCircle64: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#E6F4EA",
    alignItems: "center",
    justifyContent: "center",
  },
  noBudgetText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: "#5F6368",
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
  summaryCard: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 10,
    marginBottom: 16,
  },
  rowItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  rowValue: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  chipOn: {
    backgroundColor: "#E6F4EA",
  },
  chipOff: {
    backgroundColor: "#FEF7E0",
  },
  chipText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
  },
  chipTextOn: {
    color: "#188038",
  },
  chipTextOff: {
    color: "#B06000",
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  setUpBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  setUpBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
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
