import { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type GradientButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  accessibilityLabel: string;
  style?: ViewStyle;
  variant?: "primary" | "secondary" | "ghost" | "nothing";
};

export function GradientButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  accessibilityLabel,
  style,
  variant = "primary"
}: GradientButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    if (disabled || loading) return;
    scale.value = withTiming(0.98, { duration: 100 });
  };

  const handlePressOut = () => {
    if (disabled || loading) return;
    scale.value = withTiming(1, { duration: 100 });
  };

  const handlePress = () => {
    if (disabled || loading) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onPress();
  };

  const isPrimary = variant === "primary" || variant === "nothing";

  return (
    <Animated.View style={[styles.shell, animatedStyle, style]}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled, busy: loading }}
        disabled={disabled || loading}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        android_ripple={{ color: isPrimary ? 'rgba(255,255,255,0.2)' : 'rgba(26,115,232,0.12)' }}
        style={({ pressed }) => [
          styles.button,
          isPrimary ? styles.primaryButton : styles.secondaryButton,
          disabled && styles.disabledButton,
          pressed && !disabled && styles.pressed,
        ]}
      >
        <View style={styles.content}>
          {loading ? (
             <ActivityIndicator color={isPrimary ? colors.white : colors.primary} />
          ) : (
            <>
              {icon}
              <Text
                style={[
                  styles.label,
                  isPrimary ? styles.primaryLabel : styles.secondaryLabel,
                  disabled && styles.disabledLabel
                ]}
              >
                {label}
              </Text>
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: radius.pill, // Fully pill-shaped radius 100px
    overflow: "hidden"
  },
  button: {
    alignItems: "center",
    borderRadius: radius.pill,
    flexDirection: "row",
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.xl
  },
  primaryButton: {
    backgroundColor: colors.primary, // Filled blue #1A73E8
    borderWidth: 0,
  },
  secondaryButton: {
    backgroundColor: colors.primaryContainer, // Tonal #E8F0FE
    borderWidth: 0
  },
  disabledButton: {
    backgroundColor: colors.bgMuted,
    borderWidth: 0,
  },
  content: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center"
  },
  pressed: {
    opacity: 0.92
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    letterSpacing: 0.1
  },
  primaryLabel: {
    color: colors.white
  },
  secondaryLabel: {
    color: colors.primary // Blue text #1A73E8 on #E8F0FE
  },
  disabledLabel: {
    color: colors.textDisabled
  }
});
