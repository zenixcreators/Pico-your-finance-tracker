import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type CategoryBadgeProps = {
  label: string;
  icon?: string;
  color?: string;
  selected?: boolean;
  onPress?: () => void;
};

export function CategoryBadge({
  label,
  icon,
  color = colors.primary,
  selected = false,
  onPress
}: CategoryBadgeProps) {
  const activeColor = color || colors.primary;

  return (
    <Pressable
      accessibilityLabel={`${label} category`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      android_ripple={{ color: 'rgba(26, 115, 232, 0.12)' }}
      style={({ pressed }) => [
        styles.badge,
        selected ? styles.badgeSelected : styles.badgeUnselected,
        selected && {
          backgroundColor: colors.primaryContainer, // #E8F0FE
          borderColor: colors.primary,
        },
        pressed && styles.pressed
      ]}
    >
      <View style={styles.content}>
        {icon && (
          <Ionicons
            name={icon as any}
            size={16}
            color={selected ? colors.primary : colors.textSecondary}
          />
        )}
        <Text
          style={[
            styles.label,
            selected ? { color: colors.primary, fontFamily: fontFamily.bodyMedium } : { color: colors.textSecondary }
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  badgeUnselected: {
    backgroundColor: colors.bgSurface,
  },
  badgeSelected: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.9
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 13,
  }
});
