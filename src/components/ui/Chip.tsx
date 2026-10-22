import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { radius } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type ChipProps = {
  label: string;
  icon?: string;
  selected?: boolean;
  onPress: () => void;
};

export function Chip({
  label,
  icon,
  selected = false,
  onPress,
}: ChipProps) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withTiming(0.96, { duration: 100 });
  };

  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 100 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconColor = selected ? colors.primary : colors.textSecondary;
  const labelColor = selected ? colors.primary : colors.textSecondary;
  const activeIcon = selected ? "checkmark" : (icon || "card-outline");

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        android_ripple={{ color: 'rgba(26, 115, 232, 0.12)', borderless: false }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        style={[
          styles.chip,
          selected ? styles.selectedChip : styles.unselectedChip,
        ]}
      >
        <View style={styles.content}>
          <Ionicons
            name={activeIcon as any}
            size={selected ? 16 : 18}
            color={iconColor}
          />
          <Text
            style={[styles.label, { color: labelColor }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 40,
    borderRadius: radius.pill, // 100px pill shape
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: 160, // Max chip width 160px
  },
  unselectedChip: {
    backgroundColor: colors.bgSurface, // #FFFFFF
    borderWidth: 1,
    borderColor: colors.borderSubtle,  // 1px #DADCE0
  },
  selectedChip: {
    backgroundColor: colors.primaryContainer, // #E8F0FE tonal fill
    borderWidth: 0, // No border when selected
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    fontWeight: "500",
  },
});
