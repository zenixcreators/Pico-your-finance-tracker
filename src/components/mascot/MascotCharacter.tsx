import React, { useEffect } from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import Svg, {
  Path,
  Circle,
  Ellipse,
  G,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  useReducedMotion,
  Easing,
} from "react-native-reanimated";

export type MascotState = "cheerful" | "concerned" | "inviting";

type MascotCharacterProps = {
  state?: MascotState;
  size?: number;
  style?: ViewStyle;
};

export function MascotCharacter({
  state = "cheerful",
  size = 100,
  style,
}: MascotCharacterProps) {
  const shouldReduceMotion = useReducedMotion();

  // Shared animation values for idle motion
  const breathingScaleY = useSharedValue(1);
  const earTwitchAngle = useSharedValue(0);
  const tailAngle = useSharedValue(0);
  const eyeBlinkY = useSharedValue(1);
  const sparkScale = useSharedValue(1);
  const waveArmAngle = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    // Organic breathing loop (2.4s cycle)
    breathingScaleY.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Subtle ear twitch (every 3 seconds)
    earTwitchAngle.value = withRepeat(
      withSequence(
        withDelay(2000, withTiming(-6, { duration: 150 })),
        withTiming(4, { duration: 150 }),
        withTiming(0, { duration: 200 })
      ),
      -1,
      false
    );

    // Organic tail wag
    tailAngle.value = withRepeat(
      withSequence(
        withTiming(state === "inviting" ? 12 : 6, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(state === "inviting" ? -12 : -6, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Eye blinking
    eyeBlinkY.value = withRepeat(
      withSequence(
        withDelay(2800, withTiming(0.1, { duration: 100 })),
        withTiming(1, { duration: 120 })
      ),
      -1,
      false
    );

    // Spark tip pulse
    sparkScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 800 }),
        withTiming(1.0, { duration: 800 })
      ),
      -1,
      true
    );

    // Arm waving for inviting state
    if (state === "inviting") {
      waveArmAngle.value = withRepeat(
        withSequence(
          withTiming(-18, { duration: 400 }),
          withTiming(10, { duration: 400 })
        ),
        -1,
        true
      );
    } else {
      waveArmAngle.value = 0;
    }
  }, [shouldReduceMotion, state]);

  const bodyAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: breathingScaleY.value }],
  }));

  const earAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${earTwitchAngle.value}deg` }],
  }));

  const tailAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${tailAngle.value}deg` }],
  }));

  const eyeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: eyeBlinkY.value }],
  }));

  const sparkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkScale.value }],
  }));

  const armAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${waveArmAngle.value}deg` }],
  }));

  // Render expression mouth & eyebrows based on state
  const renderExpression = () => {
    switch (state) {
      case "concerned":
        return (
          <>
            {/* Surprised / Concerned Eyebrows */}
            <Path d="M 32 38 Q 38 34 44 37" stroke="#182338" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <Path d="M 56 37 Q 62 34 68 38" stroke="#182338" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Small O Mouth */}
            <Ellipse cx="50" cy="58" rx="3.5" ry="4.5" fill="#182338" />
          </>
        );
      case "inviting":
        return (
          <>
            {/* Cheerful Eyebrows */}
            <Path d="M 32 35 Q 38 32 44 35" stroke="#182338" strokeWidth="2" strokeLinecap="round" fill="none" />
            <Path d="M 56 35 Q 62 32 68 35" stroke="#182338" strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* Open Happy Mouth */}
            <Path d="M 44 55 Q 50 63 56 55 Z" fill="#DF5948" />
          </>
        );
      case "cheerful":
      default:
        return (
          <>
            {/* Relaxed Smile */}
            <Path d="M 44 55 Q 50 60 56 55" stroke="#182338" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
    }
  };

  return (
    <View style={[{ width: size, height: size }, styles.container, style]}>
      <Animated.View style={bodyAnimatedStyle}>
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Defs>
            {/* Body Gradient */}
            <LinearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="100">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#FFF4DB" />
            </LinearGradient>
            {/* Blue Ear & Limb Gradient */}
            <LinearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="100">
              <Stop offset="0%" stopColor="#4F86DF" />
              <Stop offset="100%" stopColor="#1A73E8" />
            </LinearGradient>
            {/* Spark Yellow Gradient */}
            <LinearGradient id="yellowGrad" x1="0" y1="0" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFE066" />
              <Stop offset="100%" stopColor="#F5C84B" />
            </LinearGradient>
          </Defs>

          {/* TAIL (Behind Body) */}
          <G origin="80, 65">
            <Animated.View style={tailAnimatedStyle}>
              {/* Lightning Tail Base */}
              <Path
                d="M 65 65 L 78 52 L 72 50 L 88 32 L 80 30 L 92 12"
                stroke="url(#blueGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {/* Spark Yellow Lightning Tip */}
              <Animated.View style={sparkAnimatedStyle}>
                <Path
                  d="M 88 20 L 96 10 L 86 14 L 92 2 L 78 16 L 84 15 Z"
                  fill="url(#yellowGrad)"
                  stroke="#E8B020"
                  strokeWidth="1"
                />
              </Animated.View>
            </Animated.View>
          </G>

          {/* EARS */}
          <G origin="50, 40">
            <Animated.View style={earAnimatedStyle}>
              {/* Left Ear */}
              <Path d="M 22 36 C 10 18 12 2 28 16 C 30 24 28 32 25 36 Z" fill="url(#blueGrad)" />
              <Path d="M 22 32 C 15 20 16 8 26 18 C 27 23 26 28 24 32 Z" fill="#E8F0FE" opacity={0.6} />

              {/* Right Ear */}
              <Path d="M 78 36 C 90 18 88 2 72 16 C 70 24 72 32 75 36 Z" fill="url(#blueGrad)" />
              <Path d="M 78 32 C 85 20 84 8 74 18 C 73 23 74 28 76 32 Z" fill="#E8F0FE" opacity={0.6} />
            </Animated.View>
          </G>

          {/* BODY */}
          {/* Main Soft Cream Body */}
          <Ellipse cx="50" cy="56" rx="28" ry="26" fill="url(#bodyGrad)" stroke="#EADFC9" strokeWidth="1.5" />

          {/* Head Shape */}
          <Circle cx="50" cy="46" r="22" fill="url(#bodyGrad)" />

          {/* BLUE FEET */}
          <Ellipse cx="36" cy="80" rx="7" ry="4" fill="url(#blueGrad)" />
          <Ellipse cx="64" cy="80" rx="7" ry="4" fill="url(#blueGrad)" />

          {/* BLUE ARMS */}
          {/* Left Arm */}
          <Ellipse cx="24" cy="58" rx="5" ry="8" fill="url(#blueGrad)" transform="rotate(20 24 58)" />

          {/* Right Arm (Waving if inviting) */}
          <G origin="76, 58">
            <Animated.View style={armAnimatedStyle}>
              <Ellipse cx="76" cy="58" rx="5" ry="8" fill="url(#blueGrad)" transform="rotate(-20 76 58)" />
            </Animated.View>
          </G>

          {/* FACIAL FEATURES */}
          {/* Signal Red Cheeks */}
          <Circle cx="32" cy="52" r="5" fill="#DF5948" opacity={0.88} />
          <Circle cx="68" cy="52" r="5" fill="#DF5948" opacity={0.88} />

          {/* Eyes (Blinking) */}
          <G origin="50, 44">
            <Animated.View style={eyeAnimatedStyle}>
              {/* Left Eye */}
              <Circle cx="38" cy="44" r="4.5" fill="#182338" />
              <Circle cx="39.5" cy="42.5" r="1.8" fill="#FFFFFF" />

              {/* Right Eye */}
              <Circle cx="62" cy="44" r="4.5" fill="#182338" />
              <Circle cx="63.5" cy="42.5" r="1.8" fill="#FFFFFF" />
            </Animated.View>
          </G>

          {/* Tiny Nose */}
          <Polygon points="48.5,49 51.5,49 50,51" fill="#182338" />

          {/* Expression Mouth & Eyebrows */}
          {renderExpression()}

          {/* Spark Yellow forehead accent */}
          <Path d="M 50 30 L 52 35 L 49 35 L 51 39 L 47 34 L 49 34 Z" fill="#F5C84B" />
        </Svg>
      </Animated.View>
    </View>
  );
}

// Simple Helper for Polygon points
function Polygon({ points, fill }: { points: string; fill: string }) {
  const pts = points.split(" ").map((p) => p.split(",").map(Number));
  const pathData = `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]} Z`;
  return <Path d={pathData} fill={fill} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
