import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { layout } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

function PlusIcon({ color }: { color: string }) {
  return (
    <View style={styles.plusContainer}>
      <View style={[styles.plusHorizontal, { backgroundColor: color }]} />
      <View style={[styles.plusVertical, { backgroundColor: color }]} />
    </View>
  );
}

type FloatingAddButtonProps = {
  onPress: () => void;
  visible?: boolean;
  label?: string; // Optional label for Extended FAB
  variant?: "primary" | "tonal";
  placement?: "floating" | "nav" | "nav-side";
  rightOffset?: number;
};

export function FloatingAddButton({
  onPress,
  visible = true,
  label,
  variant = "primary",
  placement = "floating",
  rightOffset = 12,
}: FloatingAddButtonProps) {
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withTiming(0.94, { duration: 100 });
  };

  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 100 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  const bottomOffset = layout.navHeight + Math.max(insets.bottom, 16) + 24;
  const isTonal = variant === "tonal";
  const bgColor = isTonal ? colors.primaryContainer : colors.primary;
  const fgColor = isTonal ? colors.primary : colors.white;

  const isNavSide = placement === "nav-side";
  const isNav = placement === "nav";
  const isCompactCircle = (isNavSide || isNav) && !label;

  return (
    <View
      style={[
        styles.positionWrapper,
        isNav
          ? styles.navPositionWrapper
          : isNavSide
            ? [styles.navSidePositionWrapper, { right: rightOffset }]
            : { bottom: bottomOffset },
      ]}
      pointerEvents="box-none"
    >
      <Animated.View
        style={[
          styles.fabShell,
          (isNav || isNavSide) && styles.navFabShell,
          { backgroundColor: bgColor },
          animatedStyle,
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          android_ripple={{ color: "rgba(255, 255, 255, 0.25)", borderless: true, radius: 28 }}
          accessibilityLabel={label || "Add"}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.fabButton,
            isCompactCircle && styles.circleButton,
            pressed && { opacity: 0.9 },
          ]}
        >
          <PlusIcon color={fgColor} />
          {label ? (
            <Text style={[styles.fabLabel, { color: fgColor }]}>{label}</Text>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  positionWrapper: {
    position: "absolute",
    right: 16,
    zIndex: 999,
  },
  navPositionWrapper: {
    bottom: undefined,
    left: "50%",
    marginLeft: -28,
    right: undefined,
    top: -28,
  },
  navSidePositionWrapper: {
    left: undefined,
    right: 12,
    top: 8,
  },
  fabShell: {
    height: 56,
    minWidth: 56,
    borderRadius: 28,
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  navFabShell: {
    width: 56,
    minWidth: 56,
    height: 56,
    borderWidth: 3,
    borderColor: colors.navBackground,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  fabButton: {
    height: "100%",
    minWidth: 56,
    borderRadius: 28,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  circleButton: {
    width: 50,
    height: 50,
    paddingHorizontal: 0,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  plusContainer: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  plusHorizontal: {
    position: "absolute",
    width: 18,
    height: 2.5,
    borderRadius: 1.25,
  },
  plusVertical: {
    position: "absolute",
    width: 2.5,
    height: 18,
    borderRadius: 1.25,
  },
  fabLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    fontWeight: "500",
  },
});
