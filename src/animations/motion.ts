import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export const durations = {
  fast: 150,
  normal: 350,
  slow: 450,
} as const;

export const easing = Easing.out(Easing.cubic);

export const stagger = 60;

export function getSectionEntering(index: number) {
  return FadeInDown.duration(durations.normal)
    .delay(index * stagger)
    .easing(easing)
    .withInitialValues({
      transform: [{ translateY: 14 }],
    });
}

export function usePressableScale() {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => {
    scale.value = withTiming(0.97, { duration: 120, easing: Easing.linear });
  };

  const onPressOut = () => {
    scale.value = withTiming(1, { duration: 150, easing: Easing.linear });
  };

  return { animatedStyle, onPressIn, onPressOut };
}
