import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Defs, G, RadialGradient, Rect, Stop } from "react-native-svg";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import {
  getGreeting,
  getWelcomeLayout,
  markWelcomeShown,
  selectWelcomeCategories,
} from "./welcomeState";

const angles = [-120, -60, 0, 40, 140, 180];
const circumference = 113.097;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const easing = (t: number) => t;

function reveal(value: Animated.Value, delay: number, duration: number, native = true) {
  Animated.sequence([
    Animated.timing(value, { toValue: 0, duration: 1, useNativeDriver: native }),
    Animated.delay(delay),
    Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: native }),
  ]).start();
}

type Props = {
  userName: string;
  onReady: () => void;
  onFinished: () => void;
};

export function WelcomeScreen({ userName, onReady, onFinished }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { categories, categoryBreakdown } = useMoneyStore();
  const layout = getWelcomeLayout(width, height, insets.bottom);

  // Background Ambient Blobs Floating Shared Values
  const blob1X = useRef(new Animated.Value(0)).current;
  const blob1Y = useRef(new Animated.Value(0)).current;
  const blob2X = useRef(new Animated.Value(0)).current;
  const blob2Y = useRef(new Animated.Value(0)).current;

  // Ring Arc Animations (0 -> 1)
  const arc0 = useRef(new Animated.Value(0)).current;
  const arc1 = useRef(new Animated.Value(0)).current;
  const arc2 = useRef(new Animated.Value(0)).current;
  const arc3 = useRef(new Animated.Value(0)).current;

  // Element Animations
  const coinProgress = useRef(new Animated.Value(0)).current;
  const nameProgress = useRef(new Animated.Value(0)).current;
  const greetingProgress = useRef(new Animated.Value(0)).current;
  const footerProgress = useRef(new Animated.Value(0)).current;
  const hintProgress = useRef(new Animated.Value(0)).current;
  const exitProgress = useRef(new Animated.Value(0)).current;

  // Ripples
  const ripple0 = useRef(new Animated.Value(0)).current;
  const ripple1 = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;

  // Orbit Tiles
  const tile0 = useRef(new Animated.Value(0)).current;
  const tile1 = useRef(new Animated.Value(0)).current;
  const tile2 = useRef(new Animated.Value(0)).current;
  const tile3 = useRef(new Animated.Value(0)).current;
  const tile4 = useRef(new Animated.Value(0)).current;
  const tile5 = useRef(new Animated.Value(0)).current;

  // Orbit Tile Bobbing
  const bob0 = useRef(new Animated.Value(0)).current;
  const bob1 = useRef(new Animated.Value(0)).current;
  const bob2 = useRef(new Animated.Value(0)).current;
  const bob3 = useRef(new Animated.Value(0)).current;
  const bob4 = useRef(new Animated.Value(0)).current;
  const bob5 = useRef(new Animated.Value(0)).current;

  const exiting = useRef(false);
  const firstLayout = useRef(false);
  const [layoutReady, setLayoutReady] = useState(false);
  const greeting = useMemo(() => getGreeting(new Date().getHours(), userName), [userName]);
  const selectedCategories = useMemo(
    () => selectWelcomeCategories(categories, categoryBreakdown),
    [categories, categoryBreakdown]
  );

  const finish = useCallback(() => {
    if (exiting.current) return;
    exiting.current = true;
    Animated.timing(exitProgress, { toValue: 1, duration: 250, easing, useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) onFinished();
      }
    );
  }, [exitProgress, onFinished]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    if (!firstLayout.current && event.nativeEvent.layout.width > 0 && event.nativeEvent.layout.height > 0) {
      firstLayout.current = true;
      setLayoutReady(true);
      markWelcomeShown();
    }
  }, [onReady]);

  // Some Android view hierarchies do not dispatch onLayout for an absolute-fill
  // Pressable consistently. A frame-mounted fallback keeps the welcome from
  // getting stuck with all animated values at zero.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (firstLayout.current) return;
      firstLayout.current = true;
      setLayoutReady(true);
      markWelcomeShown();
    });
    return () => cancelAnimationFrame(frame);
  }, [onReady]);

  useEffect(() => {
    if (!layoutReady) return;

    const cleanName = userName ? userName.trim() : "";
    AccessibilityInfo.announceForAccessibility(cleanName ? `Welcome, ${cleanName}` : "Welcome");

    // Start immediately after the first mounted layout; do not add another
    // requestAnimationFrame here, since that creates a visible launch pause.
    {
      // Reset the visible first frame before scheduling the staged sequence.
      // Initial values remain complete so a renderer cannot expose a blank screen.
      [arc0, arc1, arc2, arc3, coinProgress, nameProgress, greetingProgress, footerProgress, hintProgress,
        ripple0, ripple1, ripple2, tile0, tile1, tile2, tile3, tile4, tile5].forEach((value) => value.setValue(0));

      // Hide the native splash only after the animated composition is prepared
      // at frame zero. This prevents the finished fallback frame from flashing.
      onReady();

      // 1. Floating Ambient Blobs
      const float = (value: Animated.Value, toValue: number) =>
        Animated.loop(Animated.sequence([
          Animated.timing(value, { toValue, duration: 3000, easing, useNativeDriver: true }),
          Animated.timing(value, { toValue: 0, duration: 3000, easing, useNativeDriver: true }),
        ])).start();
      float(blob1X, 26); float(blob1Y, 20); float(blob2X, -24); float(blob2Y, -18);

      // 2. Ripples (100ms start, staggered 550ms)
      reveal(ripple0, 50, 1400);
      reveal(ripple1, 400, 1400);
      reveal(ripple2, 750, 1400);

      // 3. Coin first, then reveal all four color segments in their own
      // final positions at the same time.
      reveal(coinProgress, 80, 300);
      reveal(arc0, 300, 650);
      reveal(arc1, 300, 650);
      reveal(arc2, 300, 650);
      reveal(arc3, 300, 650);

      // 4. Skip Hint (700ms)
      reveal(hintProgress, 500, 250);

      // 5. Category Orbit Tiles Pop-in & Bobbing (1500ms start, staggered 120ms)
      const tiles = [tile0, tile1, tile2, tile3, tile4, tile5];
      const bobs = [bob0, bob1, bob2, bob3, bob4, bob5];
      tiles.forEach((t, i) => {
        reveal(t, 900 + i * 80, 350);
        Animated.loop(Animated.sequence([
          Animated.delay(900 + i * 200),
          Animated.timing(bobs[i], { toValue: -6, duration: 1500, easing, useNativeDriver: true }),
          Animated.timing(bobs[i], { toValue: 6, duration: 1500, easing, useNativeDriver: true }),
        ])).start();
      });

      // 7. App Name (1400ms)
      reveal(nameProgress, 850, 350);

      // 8. Greeting (1600ms)
      reveal(greetingProgress, 1050, 350);

      // 9. Footer Line (1950ms)
      reveal(footerProgress, 1350, 350);
    }

    // Automatic exit after 3000ms
    const exitTimer = setTimeout(finish, 2000);

    return () => {
      clearTimeout(exitTimer);
    };
  }, [
    arc0,
    arc1,
    arc2,
    arc3,
    blob1X,
    blob1Y,
    blob2X,
    blob2Y,
    bob0,
    bob1,
    bob2,
    bob3,
    bob4,
    bob5,
    coinProgress,
    finish,
    footerProgress,
    greetingProgress,
    hintProgress,
    nameProgress,
    layoutReady,
    ripple0,
    ripple1,
    ripple2,
    tile0,
    tile1,
    tile2,
    tile3,
    tile4,
    tile5,
    userName,
  ]);

  // Ambient Blobs Animated Styles
  const blob1Style = { transform: [{ translateX: blob1X }, { translateY: blob1Y }] };
  const blob2Style = { transform: [{ translateX: blob2X }, { translateY: blob2Y }] };
  const groupExitStyle = {
    opacity: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [{ scale: exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }],
  };

  // Each arc stays in its own final quadrant and grows from a small rounded
  // dot into its full colored segment.
  const arcStyle0 = {
    opacity: arc0,
  };
  const arcStyle1 = {
    opacity: arc1,
  };
  const arcStyle2 = {
    opacity: arc2,
  };
  const arcStyle3 = {
    opacity: arc3,
  };

  const arcDasharrays = [arc0, arc1, arc2, arc3].map((arc) =>
    arc.interpolate({
      inputRange: [0, 1],
      outputRange: [`3 ${circumference - 3}`, `24 ${circumference - 24}`],
    })
  );

  const arcStyles = [arcStyle0, arcStyle1, arcStyle2, arcStyle3];
  const coinStyle = { opacity: coinProgress, transform: [{ scale: coinProgress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1.15, 1] }) }] };

  const nameStyle = { opacity: nameProgress, transform: [{ translateY: nameProgress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] };

  const greetingStyle = { opacity: greetingProgress, transform: [{ translateY: greetingProgress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] };

  const footerStyle = { opacity: footerProgress, transform: [{ translateY: footerProgress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] };

  const hintStyle = { opacity: hintProgress };

  const ripplesValues = [ripple0, ripple1, ripple2];
  const tilesValues = [tile0, tile1, tile2, tile3, tile4, tile5];
  const bobsValues = [bob0, bob1, bob2, bob3, bob4, bob5];

  return (
    <Pressable
      onLayout={handleLayout}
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
          groupExitStyle,
        ]}
        accessible={false}
      >
        {/* Ring Box (Ripples + Google 4-Color Ring + Rupee Coin) */}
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
          {ripplesValues.map((v, i) => (
            <Ripple key={i} value={v} size={layout.ring} />
          ))}

          {/* Google 4-Color Animated Ring with 4 Animated Arc Segment Views */}
          <View style={[styles.ring, { width: layout.ring, height: layout.ring }]}>
            {[
              "#4285F4",
              "#EA4335",
              "#FBBC04",
              "#34A853",
            ].map((color, i) => (
              <Animated.View
                key={String(color)}
                style={[StyleSheet.absoluteFill, arcStyles[i]]}
              >
                <Svg width={layout.ring} height={layout.ring} viewBox="0 0 44 44">
                  <G x={22} y={22}>
                    <G rotation={[-90, 0, 90, 180][i]} origin="0,0">
                      <AnimatedCircle
                        cx={0}
                        cy={0}
                        r={18}
                        fill="none"
                        stroke={color}
                        strokeWidth={3.6}
                        strokeLinecap="round"
                        strokeDasharray={arcDasharrays[i] as any}
                      />
                    </G>
                  </G>
                </Svg>
              </Animated.View>
            ))}
          </View>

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
              progress={tilesValues[i]}
              bob={bobsValues[i]}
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

      {/* Privacy Footer Line */}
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

function Ripple({ value, size }: { value: Animated.Value; size: number }) {
  const style = {
    opacity: value.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.45, 0] }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.3] }) }],
  };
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
  progress: Animated.Value;
  bob: Animated.Value;
}) {
  const style = {
    opacity: progress,
    transform: [
      { translateY: bob },
      { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) },
    ],
  };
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
    justifyContent: "center",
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
