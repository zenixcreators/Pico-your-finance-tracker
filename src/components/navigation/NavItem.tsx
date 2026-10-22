import { useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolateColor,
  useReducedMotion,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, layout } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { animationTokens } from "@/theme/animation";

type NavItemProps = {
  isFocused: boolean;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

export function NavItem({ isFocused, label, iconName, onPress }: NavItemProps) {
  const reduceMotion = useReducedMotion();
  const focusAnim = useSharedValue(isFocused ? 1 : 0);
  const scaleAnim = useSharedValue(1);

  useEffect(() => {
    const duration = reduceMotion ? 0 : animationTokens.duration.fast;
    focusAnim.value = withTiming(isFocused ? 1 : 0, {
      duration,
      easing: animationTokens.easing,
    });
  }, [isFocused, reduceMotion]);

  const animatedPillStyle = useAnimatedStyle(() => {
    const width = 20 + focusAnim.value * (layout.navPillWidth - 20); // 20 -> 52
    const backgroundColor = interpolateColor(
      focusAnim.value,
      [0, 1],
      [colors.transparent, colors.primaryContainer] // transparent -> #E8F0FE
    );

    return {
      width,
      backgroundColor,
    };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      focusAnim.value,
      [0, 1],
      [colors.textSecondary, colors.primary] // #5F6368 -> #1A73E8
    );

    return {
      color,
    };
  });

  const animatedPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
  }));

  const handlePressIn = () => {
    scaleAnim.value = withTiming(0.92, { duration: 100 });
  };

  const handlePressOut = () => {
    scaleAnim.value = withTiming(1, { duration: 100 });
  };

  const currentIcon = isFocused ? iconName : (`${iconName}-outline` as any);
  const iconColor = isFocused ? colors.primary : colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      android_ripple={{ color: 'rgba(26, 115, 232, 0.12)', borderless: true, radius: 28 }}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.tabContent, animatedPressStyle]}>
        {/* Compact Active Pill Behind ICON ONLY */}
        <Animated.View style={[styles.pillContainer, animatedPillStyle]}>
          <Ionicons name={currentIcon} size={20} color={iconColor} />
        </Animated.View>

        {/* Label below the pill */}
        <Animated.Text style={[styles.label, animatedTextStyle]}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: layout.touchTargetMin,
    height: '100%',
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pillContainer: {
    height: layout.navPillHeight, // 28px
    borderRadius: radius.navPill, // 14px radius
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontFamily: fontFamily.bodyMedium,
    textAlign: 'center',
  },
});
