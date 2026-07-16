import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type CategoryBadgeProps = {
  label: string;
  selected?: boolean;
  onPress?: (label: string) => void;
};

export function CategoryBadge({ label, selected = false, onPress }: CategoryBadgeProps) {
  return (
    <Pressable
      accessibilityLabel={`${label} tag`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onPress?.(label)}
      style={({ pressed }) => [styles.badge, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  pressed: {
    opacity: 0.82
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  selectedLabel: {
    color: colors.white
  }
});
