import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  rightElement?: ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
};

export function ListRow({
  title,
  subtitle,
  icon,
  rightElement,
  onPress,
  style,
}: ListRowProps) {
  const content = (
    <View style={[styles.rowContainer, subtitle ? styles.rowWithSubtitle : styles.rowStandard, style]}>
      <View style={styles.leftGroup}>
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={colors.textSecondary} // #5F6368
            style={styles.icon}
          />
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
    paddingHorizontal: 16, // 16px horizontal padding
  },
  rowStandard: {
    minHeight: 56, // 56px min height for standard rows
    height: 58,
  },
  rowWithSubtitle: {
    minHeight: 68, // 68-72px for rows with subtitle
    paddingVertical: 12,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  icon: {
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamily.bodyMedium, // Roboto Medium
    fontSize: 16,
    fontWeight: "500",
    color: colors.textPrimary, // #202124
  },
  subtitle: {
    fontFamily: fontFamily.body, // Roboto Regular
    fontSize: 13,
    fontWeight: "400",
    color: colors.textSecondary, // #5F6368
    marginTop: 2,
  },
  rightGroup: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
