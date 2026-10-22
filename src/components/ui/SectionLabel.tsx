import { StyleSheet, Text, TextStyle } from "react-native";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type SectionLabelProps = {
  children: string;
  style?: TextStyle;
};

export function SectionLabel({ children, style }: SectionLabelProps) {
  return (
    <Text style={[styles.label, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary, // #5F6368
    marginBottom: 8, // 8px between label and field/chips
  },
});
