import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
  useReducedMotion,
  Easing,
  cancelAnimation,
} from "react-native-reanimated";

import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { AnimatedCounter } from "./AnimatedCounter";

type Screen2ControlProps = {
  onNext: () => void;
  replayTrigger?: number;
};

export function Screen2Control({ onNext, replayTrigger = 0 }: Screen2ControlProps) {
  const appName = Constants.expoConfig?.name || "MoneyOS";
  const reduceMotion = useReducedMotion();

  const [reviewState, setReviewState] = useState<"pending" | "confirmed" | "dismissed">("pending");

  const totalSpent = useSharedValue(3200);
  const pulseRingScale = useSharedValue(1);
  const pulseRingOpacity = useSharedValue(0.6);
  const confirmBtnScale = useSharedValue(1);

  const checkPopScale = useSharedValue(1);
  const floatTagY = useSharedValue(0);
  const floatTagOpacity = useSharedValue(0);

  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  useEffect(() => {
    setReviewState("pending");
    totalSpent.value = 3200;
    floatTagOpacity.value = 0;
    floatTagY.value = 0;

    if (!reduceMotion) {
      // Soft pulsing ring for Confirm button (1.4s, max 3 pulses)
      pulseRingScale.value = 1;
      pulseRingOpacity.value = 0.6;
      pulseRingScale.value = withRepeat(
        withTiming(1.3, { duration: 1400, easing: customEasing }),
        3,
        false
      );
      pulseRingOpacity.value = withRepeat(
        withTiming(0, { duration: 1400, easing: customEasing }),
        3,
        false
      );
    }

    return () => {
      cancelAnimation(pulseRingScale);
      cancelAnimation(pulseRingOpacity);
      cancelAnimation(totalSpent);
      cancelAnimation(confirmBtnScale);
      cancelAnimation(checkPopScale);
      cancelAnimation(floatTagY);
      cancelAnimation(floatTagOpacity);
    };
  }, [replayTrigger]);

  const handleConfirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    // Stop pulse ring
    cancelAnimation(pulseRingScale);
    cancelAnimation(pulseRingOpacity);
    pulseRingOpacity.value = 0;

    if (reduceMotion) {
      setReviewState("confirmed");
      totalSpent.value = 3320;
      return;
    }

    // Button scale 0.94 and back (120ms)
    confirmBtnScale.value = withSequence(
      withTiming(0.94, { duration: 60, easing: customEasing }),
      withTiming(1.0, { duration: 60, easing: customEasing })
    );

    // Cross fade state
    setReviewState("confirmed");

    // Check pop scale (0.6 -> 1.15 -> 1.0, 400ms)
    checkPopScale.value = 0.6;
    checkPopScale.value = withSequence(
      withTiming(1.15, { duration: 250, easing: customEasing }),
      withTiming(1.0, { duration: 150, easing: customEasing })
    );

    // Counter count up 3,200 to 3,320 (450ms)
    totalSpent.value = withTiming(3320, { duration: 450, easing: customEasing });

    // "+₹120" floats up 14px and fades out
    floatTagY.value = 0;
    floatTagOpacity.value = 1;
    floatTagY.value = withTiming(-14, { duration: 600, easing: customEasing });
    floatTagOpacity.value = withTiming(0, { duration: 600, easing: customEasing });
  };

  const handleDismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    cancelAnimation(pulseRingScale);
    cancelAnimation(pulseRingOpacity);
    pulseRingOpacity.value = 0;
    setReviewState("dismissed");
    totalSpent.value = 3200;
  };

  const pulseRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseRingScale.value }],
    opacity: pulseRingOpacity.value,
  }));

  const confirmBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: confirmBtnScale.value }],
  }));

  const checkPopStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkPopScale.value }],
  }));

  const floatTagStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatTagY.value }],
    opacity: floatTagOpacity.value,
  }));

  return (
    <View style={styles.container}>
      {/* HERO CONTAINER */}
      <View style={styles.heroCard}>
        <View style={styles.circleTopRight} accessible={false} />
        <View style={styles.circleBottomLeft} accessible={false} />

        {/* Top-Left Example Tag */}
        <View style={styles.examplePill}>
          <Text style={styles.examplePillText}>Example</Text>
        </View>

        {/* Content */}
        <View style={styles.heroContent}>
          <Text style={styles.summaryLabel}>Spent this month</Text>
          <View style={styles.totalRow}>
            <AnimatedCounter value={totalSpent} style={styles.summaryAmount} />
            <Animated.Text style={[styles.floatingPlusText, floatTagStyle]}>
              +₹120
            </Animated.Text>
          </View>

          {/* Review Card */}
          <View style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewMeta}>
                <Text style={styles.reviewTitle}>Bank debit</Text>
                <Text style={styles.reviewSubtitle}>Needs review · merchant unclear</Text>
              </View>
              <Text style={styles.reviewAmount}>₹120</Text>
            </View>

            {reviewState === "pending" ? (
              <View style={styles.btnRow}>
                {/* Confirm Button with Pulse Ring */}
                <View style={styles.confirmWrap}>
                  <Animated.View style={[styles.pulseRing, pulseRingStyle]} />
                  <Animated.View style={[styles.confirmBtnAnimated, confirmBtnStyle]}>
                    <Pressable
                      onPress={handleConfirm}
                      accessibilityLabel="Confirm payment"
                      android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
                      style={styles.confirmBtnInner}
                    >
                      <Ionicons name="checkmark" size={16} color={colors.white} />
                      <Text style={styles.confirmBtnText}>Confirm</Text>
                    </Pressable>
                  </Animated.View>
                </View>

                {/* Dismiss Button */}
                <Pressable
                  onPress={handleDismiss}
                  accessibilityLabel="Dismiss payment"
                  android_ripple={{ color: "rgba(95, 99, 104, 0.12)" }}
                  style={styles.dismissBtn}
                >
                  <Text style={styles.dismissBtnText}>Dismiss</Text>
                </Pressable>
              </View>
            ) : reviewState === "confirmed" ? (
              <View style={styles.successTile}>
                <Animated.View style={[styles.checkCircleTile, checkPopStyle]}>
                  <Ionicons name="checkmark" size={20} color="#188038" />
                </Animated.View>
                <View style={styles.successMeta}>
                  <Text style={styles.successTitle}>Added to your spending</Text>
                  <Text style={styles.successSub}>₹120 now counts toward your budget</Text>
                </View>
              </View>
            ) : (
              <View style={styles.dismissedTile}>
                <View style={styles.dismissXTile}>
                  <Ionicons name="close" size={20} color="#5F6368" />
                </View>
                <View style={styles.successMeta}>
                  <Text style={styles.dismissTitle}>Dismissed</Text>
                  <Text style={styles.dismissSub}>Your total did not change</Text>
                </View>
              </View>
            )}
          </View>

          <Text style={styles.helperLine}>
            {reviewState === "pending" ? "Try it: tap Confirm" : "Go back to replay"}
          </Text>
        </View>
      </View>

      {/* TEXT BLOCK */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>You stay in control</Text>
        <Text style={styles.body}>
          When {appName} isn't sure about a payment, it waits in Review. It only counts after you confirm it.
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
  summaryLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    position: "relative",
  },
  summaryAmount: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 34,
    color: colors.textPrimary,
  },
  floatingPlusText: {
    position: "absolute",
    right: -54,
    top: 0,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: "#188038",
  },
  reviewCard: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 12,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reviewMeta: {
    flex: 1,
  },
  reviewTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  reviewSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  reviewAmount: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 18,
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
  },
  confirmWrap: {
    flex: 1,
    height: 44,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: "rgba(26, 115, 232, 0.35)",
  },
  confirmBtnAnimated: {
    width: "100%",
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    overflow: "hidden",
  },
  confirmBtnInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  confirmBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.white,
  },
  dismissBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  dismissBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  successTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E6F4EA",
    borderRadius: radius.md,
    padding: 8,
  },
  checkCircleTile: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  successMeta: {
    flex: 1,
  },
  successTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: "#188038",
  },
  successSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  dismissedTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.bgBase,
    borderRadius: radius.md,
    padding: 8,
  },
  dismissXTile: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  dismissTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  dismissSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  helperLine: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.primary,
    marginTop: 10,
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
