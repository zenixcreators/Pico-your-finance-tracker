import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolateColor,
  useReducedMotion,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { animationTokens } from "@/theme/animation";

type PrimaryButtonProps = {
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export function PrimaryButton({
  label = "Save",
  onPress,
  disabled = false,
  loading = false,
  style,
}: PrimaryButtonProps) {
  const reduceMotion = useReducedMotion();
  const activeAnim = useSharedValue(disabled ? 0 : 1);

  useEffect(() => {
    const duration = reduceMotion ? 0 : 200; // 200ms color change
    activeAnim.value = withTiming(disabled ? 0 : 1, {
      duration,
      easing: animationTokens.easing,
    });
  }, [disabled, reduceMotion]);

  const animatedButtonStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      activeAnim.value,
      [0, 1],
      [colors.bgMuted, colors.primary] // #E8EAED -> #1A73E8
    );

    return {
      backgroundColor,
    };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      activeAnim.value,
      [0, 1],
      [colors.textDisabled, colors.white] // #9AA0A6 -> #FFFFFF
    );

    return {
      color,
    };
  });

  return (
    <Animated.View
      style={[
        styles.shell,
        { backgroundColor: disabled ? colors.bgMuted : colors.primary },
        animatedButtonStyle,
        style,
      ]}
    >
      <Pressable
        onPress={disabled || loading ? undefined : onPress}
        disabled={disabled || loading}
        android_ripple={{ color: 'rgba(255, 255, 255, 0.2)', borderless: false }}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={styles.button}
      >
        {loading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Animated.Text
            style={[
              styles.label,
              { color: disabled ? colors.textDisabled : colors.white },
              animatedTextStyle,
            ]}
          >
            {label}
          </Animated.Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: {
    height: 56, // 56px tall full-width pill
    borderRadius: radius.pill, // 100px pill shape
    overflow: "hidden",
  },
  button: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    fontWeight: "500",
  },
});
