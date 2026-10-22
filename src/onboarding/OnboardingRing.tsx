import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  SharedValue,
} from "react-native-reanimated";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type OnboardingRingProps = {
  size?: number;
  strokeWidth?: number;
  progress: SharedValue<number>; // 0.0 to 1.0
  strokeColor: SharedValue<string> | string;
  trackColor?: string;
};

export function OnboardingRing({
  size = 132,
  strokeWidth = 4,
  progress,
  strokeColor,
  trackColor = "rgba(26, 115, 232, 0.18)",
}: OnboardingRingProps) {
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = circumference * (1 - Math.min(1, Math.max(0, progress.value)));
    const stroke = typeof strokeColor === "string" ? strokeColor : strokeColor.value;
    return {
      strokeDashoffset,
      stroke,
    };
  });

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress Arc */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          strokeLinecap="round"
          origin={`${center}, ${center}`}
          rotation="-90"
        />
      </Svg>
    </View>
  );
}
