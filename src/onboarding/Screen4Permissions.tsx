import React, { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  useReducedMotion,
  Easing,
  cancelAnimation,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type Screen4PermissionsProps = {
  onAllow: () => void;
  onNotNow: () => void;
  permissionGranted?: boolean;
  replayTrigger?: number;
};

export function Screen4Permissions({
  onAllow,
  onNotNow,
  permissionGranted = false,
  replayTrigger = 0,
}: Screen4PermissionsProps) {
  const appName = Constants.expoConfig?.name || "MoneyOS";
  const reduceMotion = useReducedMotion();

  const customEasing = Easing.bezier(0.2, 0, 0, 1);

  // Card 1
  const cardOpacity1 = useSharedValue(reduceMotion ? 1 : 0);
  const cardY1 = useSharedValue(reduceMotion ? 0 : 10);
  const checkScale1 = useSharedValue(reduceMotion ? 1 : 0);

  // Card 2
  const cardOpacity2 = useSharedValue(reduceMotion ? 1 : 0);
  const cardY2 = useSharedValue(reduceMotion ? 0 : 10);
  const checkScale2 = useSharedValue(reduceMotion ? 1 : 0);

  // Card 3
  const cardOpacity3 = useSharedValue(reduceMotion ? 1 : 0);
  const cardY3 = useSharedValue(reduceMotion ? 0 : 10);
  const checkScale3 = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      cardOpacity1.value = 1;
      cardY1.value = 0;
      checkScale1.value = 1;

      cardOpacity2.value = 1;
      cardY2.value = 0;
      checkScale2.value = 1;

      cardOpacity3.value = 1;
      cardY3.value = 0;
      checkScale3.value = 1;
      return;
    }

    cardOpacity1.value = 0;
    cardY1.value = 10;
    checkScale1.value = 0;

    cardOpacity2.value = 0;
    cardY2.value = 10;
    checkScale2.value = 0;

    cardOpacity3.value = 0;
    cardY3.value = 10;
    checkScale3.value = 0;

    // Card 1 (t=600ms)
    cardOpacity1.value = withDelay(600, withTiming(1, { duration: 350, easing: customEasing }));
    cardY1.value = withDelay(600, withTiming(0, { duration: 350, easing: customEasing }));
    checkScale1.value = withDelay(
      900,
      withSequence(
        withTiming(1.15, { duration: 200, easing: customEasing }),
        withTiming(1.0, { duration: 100, easing: customEasing })
      )
    );

    // Card 2 (t=950ms)
    cardOpacity2.value = withDelay(950, withTiming(1, { duration: 350, easing: customEasing }));
    cardY2.value = withDelay(950, withTiming(0, { duration: 350, easing: customEasing }));
    checkScale2.value = withDelay(
      1250,
      withSequence(
        withTiming(1.15, { duration: 200, easing: customEasing }),
        withTiming(1.0, { duration: 100, easing: customEasing })
      )
    );

    // Card 3 (t=1300ms)
    cardOpacity3.value = withDelay(1300, withTiming(1, { duration: 350, easing: customEasing }));
    cardY3.value = withDelay(1300, withTiming(0, { duration: 350, easing: customEasing }));
    checkScale3.value = withDelay(
      1600,
      withSequence(
        withTiming(1.15, { duration: 200, easing: customEasing }),
        withTiming(1.0, { duration: 100, easing: customEasing })
      )
    );

    return () => {
      cancelAnimation(cardOpacity1);
      cancelAnimation(cardY1);
      cancelAnimation(checkScale1);
      cancelAnimation(cardOpacity2);
      cancelAnimation(cardY2);
      cancelAnimation(checkScale2);
      cancelAnimation(cardOpacity3);
      cancelAnimation(cardY3);
      cancelAnimation(checkScale3);
    };
  }, [replayTrigger]);

  const cardStyle1 = useAnimatedStyle(() => ({ opacity: cardOpacity1.value, transform: [{ translateY: cardY1.value }] }));
  const checkStyle1 = useAnimatedStyle(() => ({ transform: [{ scale: checkScale1.value }] }));

  const cardStyle2 = useAnimatedStyle(() => ({ opacity: cardOpacity2.value, transform: [{ translateY: cardY2.value }] }));
  const checkStyle2 = useAnimatedStyle(() => ({ transform: [{ scale: checkScale2.value }] }));

  const cardStyle3 = useAnimatedStyle(() => ({ opacity: cardOpacity3.value, transform: [{ translateY: cardY3.value }] }));
  const checkStyle3 = useAnimatedStyle(() => ({ transform: [{ scale: checkScale3.value }] }));

  return (
    <View style={styles.container}>
      {/* HERO CONTAINER */}
      <View style={styles.heroCard}>
        <View style={styles.circleTopRight} accessible={false} />
        <View style={styles.circleBottomLeft} accessible={false} />

        <View style={styles.heroContent}>
          <View style={styles.cardsStack}>
            {/* Card 1 */}
            <Animated.View style={[styles.card, cardStyle1]}>
              <View style={[styles.iconTile, { backgroundColor: "#E6F4EA" }]}>
                <Ionicons name="notifications-outline" size={22} color="#188038" />
              </View>
              <View style={styles.cardMeta}>
                <Text style={styles.cardTitle}>Payment notifications</Text>
                <Text style={styles.cardSub}>Only the amount, merchant and time</Text>
              </View>
              <Animated.View style={checkStyle1}>
                <Ionicons name="checkmark-circle" size={20} color="#188038" />
              </Animated.View>
            </Animated.View>

            {/* Card 2 */}
            <Animated.View style={[styles.card, cardStyle2]}>
              <View style={[styles.iconTile, { backgroundColor: "#F8F9FA" }]}>
                <Ionicons name="eye-off-outline" size={22} color="#5F6368" />
              </View>
              <View style={styles.cardMeta}>
                <Text style={styles.cardTitle}>Not your chats</Text>
                <Text style={styles.cardSub}>Messages, OTPs and passwords are ignored</Text>
              </View>
              <Animated.View style={checkStyle2}>
                <Ionicons name="checkmark-circle" size={20} color="#188038" />
              </Animated.View>
            </Animated.View>

            {/* Card 3 */}
            <Animated.View style={[styles.card, cardStyle3]}>
              <View style={[styles.iconTile, { backgroundColor: "#E8F0FE" }]}>
                <Ionicons name="phone-portrait-outline" size={22} color="#1A73E8" />
              </View>
              <View style={styles.cardMeta}>
                <Text style={styles.cardTitle}>Stays on this phone</Text>
                <Text style={styles.cardSub}>Nothing is uploaded</Text>
              </View>
              <Animated.View style={checkStyle3}>
                <Ionicons name="checkmark-circle" size={20} color="#188038" />
              </Animated.View>
            </Animated.View>
          </View>
        </View>
      </View>

      {/* TEXT BLOCK */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>What {appName} can see</Text>
        <Text style={styles.body}>
          To log payments for you, {appName} needs notification access.
        </Text>
      </View>

      {/* FOOTER BUTTON AREA */}
      <View style={styles.footerSection}>
        <Pressable
          onPress={onAllow}
          disabled={permissionGranted}
          accessibilityLabel={permissionGranted ? "Notification access is on" : "Allow notification access"}
          android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
          style={({ pressed }) => [
            styles.primaryButton,
            permissionGranted && styles.primaryButtonDisabled,
            pressed && !permissionGranted && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              permissionGranted && styles.primaryButtonTextDisabled,
            ]}
          >
            {permissionGranted ? "Notification access is on" : "Allow notification access"}
          </Text>
        </Pressable>

        <Pressable
          onPress={onNotNow}
          accessibilityLabel="Not now, I'll add expenses myself"
          style={styles.textButton}
        >
          <Text style={styles.textButtonText}>Not now, I'll add expenses myself</Text>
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
  heroContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  cardsStack: {
    width: "100%",
    gap: 8,
  },
  card: {
    width: "100%",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cardMeta: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  cardSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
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
    gap: 8,
  },
  primaryButton: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonDisabled: {
    backgroundColor: colors.bgMuted,
  },
  primaryButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.white,
  },
  primaryButtonTextDisabled: {
    color: colors.textDisabled,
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
