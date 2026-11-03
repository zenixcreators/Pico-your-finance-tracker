import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  useReducedMotion,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius } from "@/theme/spacing";
import { easing } from "@/animations/motion";

type CategoryRowProgressBarProps = {
  spent: number;
  budget: number;
};

export function CategoryRowProgressBar({ spent, budget }: CategoryRowProgressBarProps) {
  const reduceMotion = useReducedMotion();
  const progressAnim = useSharedValue(0);
  const isMounted = useRef(false);

  const ratio = budget > 0 ? spent / budget : 0;
  const clampedRatio = Math.min(1, Math.max(0, ratio));

  useEffect(() => {
    if (reduceMotion) {
      progressAnim.value = clampedRatio;
      return;
    }
    if (!isMounted.current) {
      isMounted.current = true;
      progressAnim.value = 0;
      progressAnim.value = withDelay(
        150,
        withTiming(clampedRatio, { duration: 600, easing })
      );
    } else {
      progressAnim.value = withTiming(clampedRatio, { duration: 400, easing });
    }
  }, [clampedRatio, reduceMotion]);

  // Determine fill color
  let fillColor: string = colors.primary; // #1A73E8 (<80%)
  if (ratio >= 1.0) {
    fillColor = colors.negative;         // #D93025 (>=100%)
  } else if (ratio >= 0.8) {
    fillColor = colors.warning;          // #F9AB00 (>=80%)
  }

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value * 100}%`,
  }));

  if (budget <= 0) return null;

  return (
    <View style={styles.track}>
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: fillColor,
            minWidth: spent > 0 ? 4 : 0, // Minimum fill width of 4px for spent > 0
          },
          animatedStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6, // 6px height
    backgroundColor: colors.bgMuted, // Track #E8EAED
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 6,
    width: '100%',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
