import { useCallback, useEffect, useMemo, useRef } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Defs, G, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors, categoryColors, withOpacity } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import {
  getGreeting,
  getWelcomeLayout,
  getWelcomeTiming,
  selectWelcomeCategories,
} from "./welcomeState";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const ease = Easing.bezier(0.2, 0, 0, 1);
const circumference = 113.1;
const angles = [-120, -60, 0, 40, 140, 180];

type Props = {
  userName: string;
  onReady: () => void;
  onFinished: () => void;
};

export function WelcomeScreen({ userName, onReady, onFinished }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { categories, categoryBreakdown } = useMoneyStore();
  const reducedMotion = useReducedMotion();
  const layout = getWelcomeLayout(width, height, insets.bottom);

  // Background Blobs shared values for floating ambient movement
  const blob1X = useSharedValue(0);
  const blob1Y = useSharedValue(0);
  const blob2X = useSharedValue(0);
  const blob2Y = useSharedValue(0);

  // Shared values
  const arc = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const coinProgress = useSharedValue(0);
  const nameProgress = useSharedValue(0);
  const greetingProgress = useSharedValue(0);
  const footerProgress = useSharedValue(0);
  const hintProgress = useSharedValue(0);
  const exitProgress = useSharedValue(0);

  const ripple = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const tileProgress = [
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
  ];
  const bobProgress = [
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
  ];

  const exiting = useRef(false);
  const greeting = useMemo(() => getGreeting(new Date().getHours(), userName), [userName]);
  const selectedCategories = useMemo(
    () => selectWelcomeCategories(categories, categoryBreakdown),
    [categories, categoryBreakdown]
  );

  const finish = useCallback(() => {
    if (exiting.current) return;
    exiting.current = true;
    const exitDuration = getWelcomeTiming(reducedMotion).exit;
    exitProgress.value = withTiming(1, { duration: exitDuration, easing: ease }, (done) => {
      if (done) runOnJS(onFinished)();
    });
  }, [exitProgress, onFinished, reducedMotion]);

  useEffect(() => {
    onReady();
    const cleanName = userName ? userName.trim() : "";
    AccessibilityInfo.announceForAccessibility(cleanName ? `Welcome, ${cleanName}` : "Welcome");

    if (reducedMotion) {
      arc.forEach((v) => { v.value = 1; });
      coinProgress.value = 1;
      nameProgress.value = 1;
      greetingProgress.value = 1;
      footerProgress.value = 1;
      hintProgress.value = 1;
      tileProgress.forEach((v) => { v.value = 1; });
      bobProgress.forEach((v) => { v.value = 0; });
      ripple.forEach((v) => { v.value = 1; });
    } else {
      // Floating ambient background blobs (b1 and b2 keyframes)
      blob1X.value = withRepeat(
        withSequence(
          withTiming(26, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      blob1Y.value = withRepeat(
        withSequence(
          withTiming(20, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      blob2X.value = withRepeat(
        withSequence(
          withTiming(-24, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      blob2Y.value = withRepeat(
        withSequence(
          withTiming(-18, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );

      // Ring arcs: 250ms, staggered 170ms, 550ms duration
      arc.forEach((v, i) => {
        v.value = withDelay(250 + i * 170, withTiming(1, { duration: 550, easing: ease }));
      });

      // Ripples: 100ms, 650ms, 1200ms, 2200ms duration
      ripple.forEach((v, i) => {
        v.value = withDelay(100 + i * 550, withTiming(1, { duration: 2200, easing: ease }));
      });

      // Skip hint: 700ms
      hintProgress.value = withDelay(700, withTiming(1, { duration: 400, easing: ease }));

      // Coin: 950ms (scale 0 -> 1.12 -> 1 over 500ms)
      coinProgress.value = withDelay(950, withTiming(1, { duration: 500, easing: ease }));

      // Orbit Tiles: 1100ms, staggered 120ms, 500ms duration + bobbing up/down 6px on 3s loop
      tileProgress.forEach((v, i) => {
        v.value = withDelay(1100 + i * 120, withTiming(1, { duration: 500, easing: ease }));
        bobProgress[i].value = withDelay(
          1100 + i * 350,
          withRepeat(
            withSequence(
              withTiming(-6, { duration: 1500, easing: ease }),
              withTiming(6, { duration: 1500, easing: ease })
            ),
            -1,
            true
          )
        );
      });

      // Name: 1400ms (fade + rise 12px over 500ms)
      nameProgress.value = withDelay(1400, withTiming(1, { duration: 500, easing: ease }));

      // Greeting: 1600ms (fade + rise 12px over 500ms)
      greetingProgress.value = withDelay(1600, withTiming(1, { duration: 500, easing: ease }));

      // Footer: 1950ms (fade + rise 10px over 500ms)
      footerProgress.value = withDelay(1950, withTiming(1, { duration: 500, easing: ease }));
    }

    const timer = setTimeout(finish, getWelcomeTiming(reducedMotion).hold);
    return () => clearTimeout(timer);
  }, [
    arc,
    blob1X,
    blob1Y,
    blob2X,
    blob2Y,
    bobProgress,
    coinProgress,
    finish,
    footerProgress,
    greetingProgress,
    hintProgress,
    nameProgress,
    onReady,
    reducedMotion,
    ripple,
    tileProgress,
    userName,
  ]);

  // Ambient Blob Animated Styles
  const blob1Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: blob1X.value },
      { translateY: blob1Y.value },
    ],
  }));

  const blob2Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: blob2X.value },
      { translateY: blob2Y.value },
    ],
  }));

  // Animated styles
  const groupStyle = useAnimatedStyle(() => ({
    opacity: 1 - exitProgress.value,
    transform: [{ scale: interpolate(exitProgress.value, [0, 1], [1, 1.04]) }],
  }));

  const coinStyle = useAnimatedStyle(() => ({
    opacity: coinProgress.value,
    transform: [{ scale: interpolate(coinProgress.value, [0, 0.6, 1], [0, 1.12, 1]) }],
  }));

  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameProgress.value,
    transform: [{ translateY: interpolate(nameProgress.value, [0, 1], [12, 0]) }],
  }));

  const greetingStyle = useAnimatedStyle(() => ({
    opacity: greetingProgress.value,
    transform: [{ translateY: interpolate(greetingProgress.value, [0, 1], [12, 0]) }],
  }));

  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerProgress.value,
    transform: [{ translateY: interpolate(footerProgress.value, [0, 1], [10, 0]) }],
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hintProgress.value,
  }));

  // Ring arc animated props
  const arcProps0 = useAnimatedProps(() => ({
    strokeDashoffset: interpolate(arc[0].value, [0, 1], [circumference, 89.1]),
  }));
  const arcProps1 = useAnimatedProps(() => ({
    strokeDashoffset: interpolate(arc[1].value, [0, 1], [circumference, 89.1]),
  }));
  const arcProps2 = useAnimatedProps(() => ({
    strokeDashoffset: interpolate(arc[2].value, [0, 1], [circumference, 89.1]),
  }));
  const arcProps3 = useAnimatedProps(() => ({
    strokeDashoffset: interpolate(arc[3].value, [0, 1], [circumference, 89.1]),
  }));
  const arcProps = [arcProps0, arcProps1, arcProps2, arcProps3];

  return (
    <Pressable
      style={styles.root}
      onPress={finish}
      accessibilityRole="button"
      accessibilityLabel="Skip welcome"
    >
      {/* Background Gradients & Ambient Floating Blobs */}
      <View accessible={false} style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.blob1, blob1Style]}>
          <Svg width={320} height={320}>
            <Defs>
              <RadialGradient id="b1Grad" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#4285F4" stopOpacity={0.32} />
                <Stop offset="100%" stopColor="#4285F4" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={160} cy={160} r={160} fill="url(#b1Grad)" />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.blob2, blob2Style]}>
          <Svg width={300} height={300}>
            <Defs>
              <RadialGradient id="b2Grad" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#A142F4" stopOpacity={0.22} />
                <Stop offset="100%" stopColor="#A142F4" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={150} cy={150} r={150} fill="url(#b2Grad)" />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.blob3, blob1Style]}>
          <Svg width={280} height={280}>
            <Defs>
              <RadialGradient id="b3Grad" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#34A853" stopOpacity={0.18} />
                <Stop offset="100%" stopColor="#34A853" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={140} cy={140} r={140} fill="url(#b3Grad)" />
          </Svg>
        </Animated.View>
      </View>

      {/* Main Composition Group */}
      <Animated.View
        style={[
          styles.group,
          {
            width: layout.orbit * 2 + layout.tile,
            height: layout.ring + 150,
            left: (width - (layout.orbit * 2 + layout.tile)) / 2,
            top: layout.centerY - layout.ring / 2,
          },
          groupStyle,
        ]}
        accessible={false}
      >
        {/* Ring Box (Ripples + Ring + Coin) */}
        <View
          style={[
            styles.ringBox,
            {
              left: layout.orbit + layout.tile / 2 - layout.ring / 2,
              width: layout.ring,
              height: layout.ring,
            },
          ]}
        >
          {ripple.map((v, i) => (
            <Ripple key={i} value={v} size={layout.ring} />
          ))}

          <Animated.View style={[styles.ring, { width: layout.ring, height: layout.ring }]}>
            <Svg width={layout.ring} height={layout.ring} viewBox="0 0 44 44">
              <G x={22} y={22}>
                {[
                  ["#4285F4", -90],
                  ["#EA4335", 0],
                  ["#FBBC04", 90],
                  ["#34A853", 180],
                ].map(([color, rotation], i) => (
                  <G key={String(color)} rotation={rotation as number} origin="0,0">
                    <AnimatedCircle
                      cx={0}
                      cy={0}
                      r={18}
                      fill="none"
                      stroke={color as string}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                      strokeDasharray="24 89.1"
                      animatedProps={arcProps[i]}
                    />
                  </G>
                ))}
              </G>
            </Svg>
          </Animated.View>

          {/* White Coin with Rupee Symbol */}
          <Animated.View
            style={[
              styles.coin,
              { width: layout.coin, height: layout.coin, borderRadius: layout.coin / 2 },
              coinStyle,
            ]}
          >
            <Text style={[styles.rupee, { fontSize: layout.ring * 0.24 }]}>₹</Text>
          </Animated.View>
        </View>

        {/* 6 Category Orbit Tiles */}
        {selectedCategories.map((category, i) => {
          const radians = (angles[i] * Math.PI) / 180;
          const left = layout.orbit + layout.orbit * Math.cos(radians);
          const top = layout.ring / 2 + layout.orbit * Math.sin(radians) - layout.tile / 2;
          return (
            <Tile
              key={category.id}
              category={category}
              left={left}
              top={top}
              size={layout.tile}
              progress={tileProgress[i]}
              bob={bobProgress[i]}
            />
          );
        })}

        {/* App Name */}
        <Animated.View style={[styles.name, { top: layout.ring + 28 }, nameStyle]}>
          <Text style={[styles.nameText, { fontSize: 40 * layout.fontScale }]}>Pico</Text>
        </Animated.View>

        {/* Greeting */}
        <Animated.View style={[styles.greeting, { top: layout.ring + 80 }, greetingStyle]}>
          <Text style={[styles.greetingText, { fontSize: 19 * layout.fontScale }]}>
            {greeting}
          </Text>
        </Animated.View>
      </Animated.View>

      {/* Footer Line */}
      <Animated.View
        style={[styles.footer, { bottom: layout.footerBottom }, footerStyle]}
      >
        <Ionicons name="lock-closed" size={18} color="#188038" />
        <Text style={styles.footerText}>Everything stays on this phone</Text>
      </Animated.View>

      {/* Skip Hint */}
      <Animated.Text style={[styles.hint, hintStyle]}>Tap to skip</Animated.Text>
    </Pressable>
  );
}

function Ripple({ value, size }: { value: SharedValue<number>; size: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(value.value, [0, 0.1, 1], [0, 0.45, 0]),
    transform: [{ scale: interpolate(value.value, [0, 1], [0.5, 2.3]) }],
  }));
  return (
    <Animated.View
      accessible={false}
      style={[
        styles.ripple,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

function Tile({
  category,
  left,
  top,
  size,
  progress,
  bob,
}: {
  category: { emoji: string; color: string; bgColor?: string };
  left: number;
  top: number;
  size: number;
  progress: SharedValue<number>;
  bob: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: bob.value },
      { scale: interpolate(progress.value, [0, 1], [0, 1]) },
    ],
  }));
  return (
    <Animated.View
      accessible={false}
      style={[
        styles.tile,
        {
          left,
          top,
          width: size,
          height: size,
          backgroundColor: category.bgColor || colors.bgSurface,
          borderColor: withOpacity(category.color, 0.25),
        },
        style,
      ]}
    >
      <Ionicons
        name={category.emoji as any}
        size={size * 0.5}
        color={category.color || colors.primary}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: colors.bgBase,
    overflow: "hidden",
  },
  blob1: {
    position: "absolute",
    left: -90,
    top: -80,
  },
  blob2: {
    position: "absolute",
    right: -100,
    top: 200,
  },
  blob3: {
    position: "absolute",
    left: 10,
    bottom: -110,
  },
  group: {
    position: "absolute",
  },
  ringBox: {
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
  },
  ring: {
    position: "absolute",
  },
  ripple: {
    borderColor: "rgba(26, 115, 232, 0.35)",
    borderWidth: 1.5,
    position: "absolute",
  },
  coin: {
    alignItems: "center",
    backgroundColor: colors.bgSurface,
    elevation: 2,
    justifyContent: "center",
    position: "absolute",
    shadowColor: "rgba(60, 64, 67, 0.3)",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  rupee: {
    color: "#1A73E8",
    fontFamily: fontFamily.bodyMedium,
    fontWeight: "500",
  },
  tile: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    justify.content: "center",
    position: "absolute",
  },
  name: {
    alignItems: "center",
    left: 0,
    position: "absolute",
    right: 0,
  },
  nameText: {
    color: "#202124",
    fontFamily: fontFamily.display,
    fontWeight: "500",
  },
  greeting: {
    alignItems: "center",
    left: 0,
    position: "absolute",
    right: 0,
  },
  greetingText: {
    color: "#5F6368",
    fontFamily: fontFamily.body,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    position: "absolute",
  },
  footerText: {
    color: "#5F6368",
    fontFamily: fontFamily.body,
    fontSize: 14,
  },
  hint: {
    bottom: 16,
    color: "#80868B",
    fontFamily: fontFamily.body,
    fontSize: 12,
    position: "absolute",
  },
});
