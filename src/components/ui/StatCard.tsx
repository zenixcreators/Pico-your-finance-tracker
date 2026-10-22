import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors } from "@/theme/colors";
import { radius } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type StatCardProps = {
  value: string | number;
  label: string;
  style?: ViewStyle;
};

export function StatCard({ value, label, style }: StatCardProps) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 80,
    height: 84,
    backgroundColor: colors.bgSurface, // #FFFFFF
    borderRadius: radius.card,         // 24px radius
    borderWidth: 1,
    borderColor: colors.borderSubtle,  // 1px #DADCE0 border
    padding: 16,
    justifyContent: "center",
    gap: 2,
  },
  value: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    fontWeight: "500",
    color: colors.textPrimary, // #202124
    includeFontPadding: false,
  },
  label: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    fontWeight: "400",
    color: colors.textSecondary, // #5F6368
  },
});
