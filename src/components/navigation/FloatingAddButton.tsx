import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius, layout } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type FloatingAddButtonProps = {
  onPress: () => void;
  visible?: boolean;
  label?: string; // Optional label for Extended FAB (e.g. "Add category")
  variant?: "primary" | "tonal";
};

export function FloatingAddButton({
  onPress,
  visible = true,
  label,
  variant = "primary",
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

  const bottomOffset = layout.navHeight + Math.max(insets.bottom, 16) + 24; // Floating comfortably above nav bar
  const isTonal = variant === "tonal";
  const bgColor = isTonal ? colors.primaryContainer : colors.primary; // #1A73E8 or #E8F0FE
  const fgColor = isTonal ? colors.primary : colors.white; // #FFFFFF or #1A73E8

  return (
    <View style={[styles.positionWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
      <Animated.View style={[styles.fabShell, { backgroundColor: bgColor }, animatedStyle]}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          android_ripple={{ color: 'rgba(255, 255, 255, 0.2)', borderless: true }}
          accessibilityLabel={label || "Add"}
          accessibilityRole="button"
          style={styles.fabButton}
        >
          <Ionicons name="add" size={24} color={fgColor} />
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
    position: 'absolute',
    right: 16, // 16px from right edge
    zIndex: 999,
  },
  fabShell: {
    height: 56, // 56px height
    minWidth: 56,
    borderRadius: radius.md, // 16px radius
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14, // Low opacity soft shadow
    shadowRadius: 5,
    elevation: 3, // Elevation 3
  },
  fabButton: {
    height: '100%',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fabLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14, // 14px Medium
    fontWeight: "500",
  },
});
