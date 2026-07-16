import { ReactNode } from "react";
import { useEffect } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";

type GradientCardProps = {
  children: ReactNode;
  style?: ViewStyle;
};

export function GradientCard({ children, style }: GradientCardProps) {
  const opacity = useSharedValue(0.1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.2, { duration: 4000 }), withTiming(0.1, { duration: 4000 })),
      -1,
      true
    );
  }, [opacity]);

  const arcStyle = useAnimatedStyle(() => ({
    opacity: opacity.value
  }));

  return (
    <View style={[styles.card, style]}>
      <Animated.View pointerEvents="none" style={[styles.arc, arcStyle]}>
        <LinearGradient
          colors={[colors.glassHighlight, colors.transparent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.xl,
    overflow: "hidden",
    padding: spacing.xl,
    shadowColor: colors.glassShadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.36,
    shadowRadius: 30
  },
  arc: {
    borderRadius: 180,
    height: 240,
    position: "absolute",
    right: -96,
    top: -120,
    transform: [{ rotate: "28deg" }],
    width: 280
  }
});
