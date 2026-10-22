import { ReactNode } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";

type GradientCardProps = {
  children: ReactNode;
  style?: ViewStyle;
};

export function GradientCard({ children, style }: GradientCardProps) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface, // #FFFFFF
    borderColor: colors.borderSubtle,   // 1px #DADCE0
    borderWidth: 1,
    borderRadius: radius["2xl"],        // 24-28px radius
    padding: spacing.xl,
    overflow: 'hidden'
  }
});
