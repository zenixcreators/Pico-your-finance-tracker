import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, withOpacity } from "@/theme/colors";
import { radius } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  rightElement?: ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
};

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor = colors.primary,
  iconBg = withOpacity(colors.primary, 0.1),
  rightElement,
  onPress,
  style,
}: ListRowProps) {
  const content = (
    <View style={[styles.rowContainer, subtitle ? styles.rowWithSubtitle : styles.rowStandard, style]}>
      <View style={styles.leftGroup}>
        {icon && (
          <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
            <Ionicons
              name={icon}
              size={15}
              color={iconColor}
            />
          </View>
        )}
        <View style={styles.textContainer}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {rightElement ? <View style={styles.rightGroup}>{rightElement}</View> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  rowStandard: {
    minHeight: 46,
    height: 48,
  },
  rowWithSubtitle: {
    minHeight: 52,
    paddingVertical: 8,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    fontWeight: "400",
    color: colors.textSecondary,
    marginTop: 1,
  },
  rightGroup: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
