import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type GradientButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  accessibilityLabel: string;
  style?: ViewStyle;
  variant?: "primary" | "nothing";
};

export function GradientButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  accessibilityLabel,
  style,
  variant = "nothing"
}: GradientButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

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
        style={({ pressed }) => [
          styles.button,
          variant === "nothing" ? styles.nothingButton : styles.primaryButton,
          disabled && styles.disabled
        ]}
      >
        <View style={styles.content}>
          {loading ? <ActivityIndicator color={variant === "nothing" ? colors.ink : colors.white} /> : icon}
          {!loading ? (
            <Text style={[styles.label, variant === "nothing" && styles.nothingLabel]}>{label}</Text>
          ) : null}
          {variant === "nothing" && !loading && <View style={styles.redDot} />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: radius.full,
    overflow: "hidden"
  },
  button: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: spacing.xl
  },
  primaryButton: {
    backgroundColor: colors.ink
  },
  nothingButton: {
    backgroundColor: colors.bgBase,
    borderColor: colors.ink,
    borderWidth: 1.5
  },
  content: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center"
  },
  disabled: {
    opacity: 0.4
  },
  label: {
    color: colors.white,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  nothingLabel: {
    color: colors.ink,
    fontFamily: fontFamily.monoBold,
    textTransform: "uppercase"
  },
  redDot: {
    backgroundColor: "#FF0000",
    borderRadius: 2,
    height: 4,
    marginLeft: 4,
    width: 4
  }
});
