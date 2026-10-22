import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  useReducedMotion,
  Easing,
  cancelAnimation,
} from "react-native-reanimated";

import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { AnimatedCounter } from "./AnimatedCounter";

type Screen1IntroProps = {
  onNext: () => void;
  replayTrigger?: number;
};

const PAYMENTS = [
  { id: "1", app: "Google Pay", merchant: "Tea stall", category: "UPI", amount: 40, icon: "cafe" },
  { id: "2", app: "Google Pay", merchant: "Netflix", category: "Subscription", amount: 199, icon: "tv" },
  { id: "3", app: "Google Pay", merchant: "Zomato", category: "Food delivery", amount: 320, icon: "restaurant" },
];

export function Screen1Intro({ onNext, replayTrigger = 0 }: Screen1IntroProps) {
  const appName = Constants.expoConfig?.name || "MoneyOS";
  const reduceMotion = useReducedMotion();

  // Shared Values for Animations
  const totalAmount = useSharedValue(reduceMotion ? 559 : 0);
  const currentPaymentIndex = useState(0);

  // Animation values for notification cards & rows
  const notifOpacity1 = useSharedValue(0);
  const notifY1 = useSharedValue(-20);
  const rowOpacity1 = useSharedValue(reduceMotion ? 1 : 0);
  const rowY1 = useSharedValue(reduceMotion ? 0 : 8);

  const notifOpacity2 = useSharedValue(0);
  const notifY2 = useSharedValue(-20);
  const rowOpacity2 = useSharedValue(reduceMotion ? 1 : 0);
  const rowY2 = useSharedValue(reduceMotion ? 0 : 8);

  const notifOpacity3 = useSharedValue(0);
  const notifY3 = useSharedValue(-20);
  const rowOpacity3 = useSharedValue(reduceMotion ? 1 : 0);
  const rowY3 = useSharedValue(reduceMotion ? 0 : 8);

  const footerLineOpacity = useSharedValue(reduceMotion ? 1 : 0);

  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  const runAnimation = () => {
    if (reduceMotion) {
      totalAmount.value = 559;
      rowOpacity1.value = 1;
      rowY1.value = 0;
      rowOpacity2.value = 1;
      rowY2.value = 0;
      rowOpacity3.value = 1;
      rowY3.value = 0;
      footerLineOpacity.value = 1;
      return;
    }

    // Reset initial values
    totalAmount.value = 0;

    notifOpacity1.value = 0;
    notifY1.value = -20;
    rowOpacity1.value = 0;
    rowY1.value = 8;

    notifOpacity2.value = 0;
    notifY2.value = -20;
    rowOpacity2.value = 0;
    rowY2.value = 8;

    notifOpacity3.value = 0;
    notifY3.value = -20;
    rowOpacity3.value = 0;
    rowY3.value = 8;

    footerLineOpacity.value = 0;

    // PAYMENT 1 (Starts at 300ms)
    // 1a. Notif slide down & fade in (350ms)
    notifOpacity1.value = withDelay(300, withTiming(1, { duration: 150, easing: customEasing }));
    notifY1.value = withDelay(300, withTiming(0, { duration: 150, easing: customEasing }));

    // 1b. Hold 450ms (at t=1100ms), then drop 34px and fade out (350ms)
    notifOpacity1.value = withDelay(1100, withTiming(0, { duration: 150, easing: customEasing }));
    notifY1.value = withDelay(1100, withTiming(34, { duration: 150, easing: customEasing }));

    // 1c. Row 1 fades in & rises 8px (350ms) at t=1100ms
    rowOpacity1.value = withDelay(1100, withTiming(1, { duration: 150, easing: customEasing }));
    rowY1.value = withDelay(1100, withTiming(0, { duration: 150, easing: customEasing }));
    totalAmount.value = withDelay(1100, withTiming(40, { duration: 500, easing: customEasing }));

    // PAYMENT 2 (Starts at 1800ms)
    notifOpacity2.value = withDelay(1800, withTiming(1, { duration: 150, easing: customEasing }));
    notifY2.value = withDelay(1800, withTiming(0, { duration: 150, easing: customEasing }));

    notifOpacity2.value = withDelay(2600, withTiming(0, { duration: 150, easing: customEasing }));
    notifY2.value = withDelay(2600, withTiming(34, { duration: 150, easing: customEasing }));

    rowOpacity2.value = withDelay(2600, withTiming(1, { duration: 150, easing: customEasing }));
    rowY2.value = withDelay(2600, withTiming(0, { duration: 150, easing: customEasing }));
    totalAmount.value = withDelay(2600, withTiming(239, { duration: 500, easing: customEasing }));

    // PAYMENT 3 (Starts at 3300ms)
    notifOpacity3.value = withDelay(3300, withTiming(1, { duration: 150, easing: customEasing }));
    notifY3.value = withDelay(3300, withTiming(0, { duration: 150, easing: customEasing }));

    notifOpacity3.value = withDelay(4100, withTiming(0, { duration: 150, easing: customEasing }));
    notifY3.value = withDelay(4100, withTiming(34, { duration: 150, easing: customEasing }));

    rowOpacity3.value = withDelay(4100, withTiming(1, { duration: 150, easing: customEasing }));
    rowY3.value = withDelay(4100, withTiming(0, { duration: 150, easing: customEasing }));
    totalAmount.value = withDelay(4100, withTiming(559, { duration: 500, easing: customEasing }));

    // Final Footer Line
    footerLineOpacity.value = withDelay(4600, withTiming(1, { duration: 400, easing: customEasing }));
  };

  useEffect(() => {
    runAnimation();
    return () => {
      cancelAnimation(totalAmount);
      cancelAnimation(notifOpacity1);
      cancelAnimation(notifY1);
      cancelAnimation(rowOpacity1);
      cancelAnimation(rowY1);
      cancelAnimation(notifOpacity2);
      cancelAnimation(notifY2);
      cancelAnimation(rowOpacity2);
      cancelAnimation(rowY2);
      cancelAnimation(notifOpacity3);
      cancelAnimation(notifY3);
      cancelAnimation(rowOpacity3);
      cancelAnimation(rowY3);
      cancelAnimation(footerLineOpacity);
    };
  }, [replayTrigger]);

  // Animated Styles
  const notifStyle1 = useAnimatedStyle(() => ({ opacity: notifOpacity1.value, transform: [{ translateY: notifY1.value }] }));
  const rowStyle1 = useAnimatedStyle(() => ({ opacity: rowOpacity1.value, transform: [{ translateY: rowY1.value }] }));

  const notifStyle2 = useAnimatedStyle(() => ({ opacity: notifOpacity2.value, transform: [{ translateY: notifY2.value }] }));
  const rowStyle2 = useAnimatedStyle(() => ({ opacity: rowOpacity2.value, transform: [{ translateY: rowY2.value }] }));

  const notifStyle3 = useAnimatedStyle(() => ({ opacity: notifOpacity3.value, transform: [{ translateY: notifY3.value }] }));
  const rowStyle3 = useAnimatedStyle(() => ({ opacity: rowOpacity3.value, transform: [{ translateY: rowY3.value }] }));

  const footerStyle = useAnimatedStyle(() => ({ opacity: footerLineOpacity.value }));

  return (
    <View style={styles.container}>
      {/* HERO CONTAINER */}
      <View style={styles.heroCard}>
        {/* Clipped Decorative Background Circles */}
        <View style={styles.circleTopRight} accessible={false} />
        <View style={styles.circleBottomLeft} accessible={false} />

        {/* Top-Left Example Tag */}
        <View style={styles.examplePill}>
          <Text style={styles.examplePillText}>Example</Text>
        </View>

        {/* Hero Content Area */}
        <View style={styles.heroContent}>
          {/* Header Total Counter */}
          <Text style={styles.todayHeaderLabel}>Today</Text>
          <AnimatedCounter value={totalAmount} style={styles.counterText} />

          {/* Active Floating Notification Layer */}
          <View style={styles.notifLayer}>
            <Animated.View style={[styles.notificationCard, notifStyle1]}>
              <View style={styles.notifIconCircle}>
                <Ionicons name="notifications-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifHeader}>Google Pay · now</Text>
                <Text style={styles.notifBody}>Paid ₹40 to Tea stall</Text>
              </View>
            </Animated.View>

            <Animated.View style={[styles.notificationCard, notifStyle2]}>
              <View style={styles.notifIconCircle}>
                <Ionicons name="notifications-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifHeader}>Google Pay · now</Text>
                <Text style={styles.notifBody}>Paid ₹199 to Netflix</Text>
              </View>
            </Animated.View>

            <Animated.View style={[styles.notificationCard, notifStyle3]}>
              <View style={styles.notifIconCircle}>
                <Ionicons name="notifications-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifHeader}>Google Pay · now</Text>
                <Text style={styles.notifBody}>Paid ₹320 to Zomato</Text>
              </View>
            </Animated.View>
          </View>

          {/* Logged Rows Stack */}
          <View style={styles.rowsStack}>
            <Animated.View style={[styles.expenseRowCard, rowStyle1]}>
              <View style={styles.foodTile}>
                <Ionicons name="cafe" size={20} color={colors.primary} />
              </View>
              <View style={styles.rowMeta}>
                <Text style={styles.rowTitle}>Tea stall</Text>
                <Text style={styles.rowSub}>UPI · just now</Text>
              </View>
              <Text style={styles.rowAmount}>₹40</Text>
            </Animated.View>

            <Animated.View style={[styles.expenseRowCard, rowStyle2]}>
              <View style={styles.foodTile}>
                <Ionicons name="tv" size={20} color={colors.primary} />
              </View>
              <View style={styles.rowMeta}>
                <Text style={styles.rowTitle}>Netflix</Text>
                <Text style={styles.rowSub}>Subscription · just now</Text>
              </View>
              <Text style={styles.rowAmount}>₹199</Text>
            </Animated.View>

            <Animated.View style={[styles.expenseRowCard, rowStyle3]}>
              <View style={styles.foodTile}>
                <Ionicons name="restaurant" size={20} color={colors.primary} />
              </View>
              <View style={styles.rowMeta}>
                <Text style={styles.rowTitle}>Zomato</Text>
                <Text style={styles.rowSub}>Food delivery · just now</Text>
              </View>
              <Text style={styles.rowAmount}>₹320</Text>
            </Animated.View>
          </View>

          {/* All Caught Line */}
          <Animated.Text style={[styles.allCaughtText, footerStyle]}>
            ₹559 in 3 small payments. All caught.
          </Animated.Text>
        </View>
      </View>

      {/* TEXT BLOCK (Exactly 14px gap below Hero) */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>Pay as usual. {appName} logs it.</Text>
        <Text style={styles.body}>
          {appName} reads payment notifications on this phone and adds the expense for you. No bank login needed.
        </Text>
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
      </View>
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
  todayHeaderLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  counterText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 30,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  notifLayer: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 20,
  },
  notificationCard: {
    position: "absolute",
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  notifIconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  notifContent: {
    flex: 1,
  },
  notifHeader: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  notifBody: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  rowsStack: {
    width: "100%",
    gap: 8,
  },
  expenseRowCard: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  foodTile: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: withOpacity(colors.primary, 0.12),
    alignItems: "center",
    justifyContent: "center",
  },
  rowMeta: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  rowSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  rowAmount: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  allCaughtText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
    marginTop: 8,
  },
  textBlock: {
    marginBottom: 16,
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
  footerSection: {
    paddingBottom: spacing.xs,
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
  pressed: {
    opacity: 0.88,
  },
});
