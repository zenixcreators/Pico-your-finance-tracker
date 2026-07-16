import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type AIInsightCardProps = {
  text?: string;
  loading?: boolean;
  emptyText?: string;
  icon?: ReactNode;
};

export function AIInsightCard({ text, loading = false, emptyText = "No AI insight yet.", icon }: AIInsightCardProps) {
  const body = loading ? "Generating insight..." : text ?? emptyText;

  return (
    <View style={[styles.card, { borderColor: colors.info }]}>
      <View style={[styles.border, { backgroundColor: colors.info }]} />
      <View style={styles.icon}>
        {icon ?? <Ionicons color={colors.info} name="sparkles" size={16} />}
      </View>
      <Text style={[styles.text, { color: colors.info }]}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "flex-start",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 72,
    overflow: "hidden",
    padding: spacing.md
  },
  border: {
    backgroundColor: colors.glassHighlight,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
    width: 3
  },
  icon: {
    paddingTop: spacing.xxs
  },
  text: {
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    lineHeight: 22
  }
});
