import React from "react";
import { StyleSheet, TextInput, TextStyle } from "react-native";
import Animated, {
  useAnimatedProps,
  SharedValue,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

type AnimatedCounterProps = {
  value: SharedValue<number>;
  style?: TextStyle | TextStyle[];
  prefix?: string;
  suffix?: string;
};

export function AnimatedCounter({
  value,
  style,
  prefix = "₹",
  suffix = "",
}: AnimatedCounterProps) {
  const animatedProps = useAnimatedProps(() => {
    const rounded = Math.round(value.value);
    const formatted = rounded.toLocaleString("en-IN");
    return {
      text: `${prefix}${formatted}${suffix}`,
      value: `${prefix}${formatted}${suffix}`,
    } as any;
  });

  return (
    <AnimatedTextInput
      underlineColorAndroid="transparent"
      editable={false}
      style={[styles.counterInput, style]}
      animatedProps={animatedProps}
    />
  );
}

const styles = StyleSheet.create({
  counterInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 20,
    color: colors.textPrimary,
    padding: 0,
    margin: 0,
    textAlign: "center",
  },
});
