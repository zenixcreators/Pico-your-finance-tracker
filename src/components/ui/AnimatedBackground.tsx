import { useEffect } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Svg, { Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
  useReducedMotion,
  SharedValue,
} from "react-native-reanimated";

import { colors, darkColors } from "@/theme/colors";

const { width } = Dimensions.get("window");

type AnimatedBackgroundProps = {
  tabName?: "Home" | "Analysis" | "Explore" | "Profile";
  scrollY?: SharedValue<number>;
  budgetRatio?: number; // On Home: spent / budget ratio
};

function OrbSvg({ id, color, opacity = 0.40 }: { id: string; color: string; opacity?: number }) {
  return (
    <Svg height="100%" width="100%">
      <Defs>
        <RadialGradient
          id={id}
          cx="50%"
          cy="50%"
          rx="50%"
          ry="50%"
          fx="50%"
          fy="50%"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <Stop offset="55%" stopColor={color} stopOpacity={opacity * 0.45} />
          <Stop offset="100%" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

export function AnimatedBackground({
  tabName = "Home",
  scrollY,
  budgetRatio = 0,
}: AnimatedBackgroundProps) {
  const reduceMotion = useReducedMotion();
  const isDark = false;
  const baseOpacity = 0.42;

  // Shared values for Orb A (Top-Left Google Blue)
  const orbAX = useSharedValue(-30);
  const orbAY = useSharedValue(-20);
  const orbAScale = useSharedValue(1);

  // Shared values for Orb B (Top-Right Soft Purple)
  const orbBX = useSharedValue(width - 220);
  const orbBY = useSharedValue(-30);
  const orbBScale = useSharedValue(1);

  // Shared values for Orb C (Lower Header Teal)
  const orbCX = useSharedValue(width * 0.25);
  const orbCY = useSharedValue(70);
  const orbCScale = useSharedValue(1);

  const colorProgress = useSharedValue(0);

  useEffect(() => {
    colorProgress.value = withTiming(1, { duration: 400 });
  }, [tabName, budgetRatio]);

  useEffect(() => {
    if (reduceMotion) {
      orbAX.value = -50;
      orbAY.value = -20;
      orbAScale.value = 1;

      orbBX.value = width - 220;
      orbBY.value = -30;
      orbBScale.value = 1;

      orbCX.value = width * 0.15;
      orbCY.value = 70;
      orbCScale.value = 1;
      return;
    }

    // Active, fluid floating motion (4,500ms - 6,500ms 2D drift loops)
    // Orb A Floating Drift
    orbAX.value = withRepeat(
      withTiming(-50 + 110, { duration: 4800, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
      -1,
      true
    );
    orbAY.value = withRepeat(
      withTiming(-20 + 90, { duration: 5600, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
      -1,
      true
    );
    orbAScale.value = withRepeat(
      withTiming(1.22, { duration: 4000, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
      -1,
      true
    );

    // Orb B Floating Drift
    orbBX.value = withDelay(
      300,
      withRepeat(
        withTiming(width - 220 - 120, { duration: 5200, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );
    orbBY.value = withDelay(
      300,
      withRepeat(
        withTiming(-30 + 110, { duration: 6200, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );
    orbBScale.value = withDelay(
      500,
      withRepeat(
        withTiming(1.18, { duration: 4500, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );

    // Orb C Floating Drift
    orbCX.value = withDelay(
      600,
      withRepeat(
        withTiming(width * 0.15 + 100, { duration: 4200, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );
    orbCY.value = withDelay(
      600,
      withRepeat(
        withTiming(70 - 80, { duration: 5000, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );
    orbCScale.value = withDelay(
      800,
      withRepeat(
        withTiming(1.25, { duration: 3800, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        true
      )
    );
  }, [reduceMotion]);

  const animatedOrbAStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: orbAX.value },
      { translateY: orbAY.value },
      { scale: orbAScale.value },
    ],
  }));

  const animatedOrbBStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: orbBX.value },
      { translateY: orbBY.value },
      { scale: orbBScale.value },
    ],
  }));

  const animatedOrbCStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: orbCX.value },
      { translateY: orbCY.value },
      { scale: orbCScale.value },
    ],
  }));

  const containerAnimatedStyle = useAnimatedStyle(() => {
    if (!scrollY) return { translateY: 0, opacity: 1 };

    const translateY = scrollY.value * 0.3; // 0.3x scroll speed parallax
    const opacity = interpolate(
      scrollY.value,
      [0, 300],
      [1, 0],
      Extrapolation.CLAMP
    ); // Fades to 0 opacity by 300px scroll

    return {
      transform: [{ translateY }],
      opacity,
    };
  });

  // Determine string colors based on Tab & Home Budget Ratio
  let colorA: string = colors.googleBlue;   // #4285F4
  let colorB: string = "#A142F4";           // Soft Purple
  let colorC: string = "#12B5CB";           // Teal

  if (tabName === "Home") {
    if (budgetRatio >= 1.0) {
      colorA = colors.googleRed;   // #EA4335 (Red at 100%+)
    } else if (budgetRatio >= 0.8) {
      colorA = colors.googleYellow; // #FBBC04 (Amber at 80%+)
    } else {
      colorA = colors.googleBlue;  // #4285F4
    }
    colorB = "#A142F4"; // Soft Purple
    colorC = "#12B5CB"; // Teal
  } else if (tabName === "Analysis") {
    colorA = "#A142F4"; // Soft Purple
    colorB = "#12B5CB"; // Teal
    colorC = colors.googleBlue; // #4285F4
  } else if (tabName === "Explore") {
    colorA = "#12B5CB"; // Teal
    colorB = colors.googleGreen; // #34A853
    colorC = "#A142F4"; // Soft Purple
  } else if (tabName === "Profile") {
    colorA = colors.googleBlue;   // #4285F4
    colorB = colors.googleYellow; // #FBBC04
    colorC = "#A142F4"; // Soft Purple
  }

  const activeOpacity = (tabName === "Home" && budgetRatio >= 0.8) ? 0.28 : baseOpacity;

  return (
    <View style={styles.backgroundRoot} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? darkColors.bgBase : colors.bgBase }]} />

      <Animated.View style={[styles.headerContainer, containerAnimatedStyle]}>
        {/* Orb A: Top Left */}
        <Animated.View style={[styles.orbShell, animatedOrbAStyle]}>
          <OrbSvg id={`orbA_${tabName}_${budgetRatio >= 1 ? 'danger' : budgetRatio >= 0.8 ? 'warn' : 'norm'}`} color={colorA} opacity={activeOpacity} />
        </Animated.View>

        {/* Orb B: Top Right */}
        <Animated.View style={[styles.orbShell, animatedOrbBStyle]}>
          <OrbSvg id={`orbB_${tabName}`} color={colorB} opacity={activeOpacity} />
        </Animated.View>

        {/* Orb C: Lower Header */}
        <Animated.View style={[styles.orbShell, animatedOrbCStyle]}>
          <OrbSvg id={`orbC_${tabName}`} color={colorC} opacity={activeOpacity} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backgroundRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  headerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height:460, // Top ~40% of screen behind header
    overflow: "hidden",
  },
  orbShell: {
    position: "absolute",
    width: 300, // 320px wide floating gradient orbs
    height: 360,
  },
});
