import { useEffect } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import Svg, { Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  Extrapolation,
  SharedValue,
} from "react-native-reanimated";

import { colors, darkColors } from "@/theme/colors";

const { width } = Dimensions.get("window");

type AnimatedBackgroundProps = {
  tabName?: "Home" | "Analysis" | "Explore" | "Profile";
  scrollY?: SharedValue<number>;
  budgetRatio?: number; // On Home: spent / budget ratio
};

function OrbSvg({ id, color, opacity = 0.35 }: { id: string; color: string; opacity?: number }) {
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
          <Stop offset="55%" stopColor={color} stopOpacity={opacity * 0.4} />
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
  const isDark = false;
  const baseOpacity = 0.38;

  const containerAnimatedStyle = useAnimatedStyle(() => {
    if (!scrollY) return { translateY: 0, opacity: 1 };

    const translateY = scrollY.value * 0.3; // 0.3x scroll speed parallax
    const opacity = interpolate(
      scrollY.value,
      [0, 300],
      [1, 0],
      Extrapolation.CLAMP
    );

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

  const activeOpacity = (tabName === "Home" && budgetRatio >= 0.8) ? 0.25 : baseOpacity;

  return (
    <View style={styles.backgroundRoot} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? darkColors.bgBase : colors.bgBase }]} />

      <Animated.View style={[styles.headerContainer, containerAnimatedStyle]}>
        {/* Orb A: Top Left */}
        <View style={[styles.orbShell, styles.orbA]}>
          <OrbSvg id="fixed_orb_A" color={colorA} opacity={activeOpacity} />
        </View>

        {/* Orb B: Top Right */}
        <View style={[styles.orbShell, styles.orbB]}>
          <OrbSvg id="fixed_orb_B" color={colorB} opacity={activeOpacity} />
        </View>

        {/* Orb C: Lower Header */}
        <View style={[styles.orbShell, styles.orbC]}>
          <OrbSvg id="fixed_orb_C" color={colorC} opacity={activeOpacity} />
        </View>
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
    height: 460,
    overflow: "hidden",
  },
  orbShell: {
    position: "absolute",
    width: 300,
    height: 360,
  },
  orbA: {
    top: -20,
    left: -40,
  },
  orbB: {
    top: -30,
    right: -40,
  },
  orbC: {
    top: 90,
    left: width * 0.2,
  },
});
