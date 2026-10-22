import { ReactNode } from "react";
import { View, ViewStyle } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import Animated, {
  FadeInDown,
  useReducedMotion,
} from "react-native-reanimated";

import { animationTokens } from "@/theme/animation";

type AnimatedScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
};

export function AnimatedScreen({ children, style }: AnimatedScreenProps) {
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <View style={[{ flex: 1 }, style]}>{children}</View>;
  }

  // Key updates when focused to trigger entrance animation on tab focus, without unmounting when unfocused
  const focusKey = isFocused ? 'focused' : 'unfocused';

  return (
    <Animated.View
      key={focusKey}
      entering={isFocused ? FadeInDown.duration(animationTokens.duration.slow).easing(animationTokens.easing) : undefined}
      style={[{ flex: 1 }, style]}
    >
      {children}
    </Animated.View>
  );
}

type StaggeredRowProps = {
  children: ReactNode;
  index: number;
  style?: ViewStyle;
};

export function StaggeredRow({ children, index, style }: StaggeredRowProps) {
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <View style={style}>{children}</View>;
  }

  const cappedIndex = Math.min(index, animationTokens.maxStaggeredRows);
  const delay = cappedIndex * animationTokens.duration.stagger; // 50ms per row capped at 6 rows (300ms max)

  return (
    <Animated.View
      key={isFocused ? `row-${index}-focused` : `row-${index}`}
      entering={
        isFocused
          ? FadeInDown.delay(delay)
              .duration(animationTokens.duration.slow)
              .easing(animationTokens.easing)
          : undefined
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}
