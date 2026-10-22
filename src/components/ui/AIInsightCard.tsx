import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type AIInsightCardProps = {
  text?: string;
  loading?: boolean;
  emptyText?: string;
  icon?: ReactNode;
};

export function AIInsightCard({ text, loading = false, emptyText = "Data acquisition in progress.", icon }: AIInsightCardProps) {
  const body = loading ? "Synthesizing spending patterns..." : text ?? emptyText;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          {icon ?? <Ionicons color={colors.primary} name="sparkles" size={16} />}
        </View>
        <Text style={styles.title}>Smart Insight</Text>
      </View>
      <Text style={styles.text}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius["2xl"],
    padding: spacing.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: radius.xs,
    backgroundColor: colors.primaryContainer, // #E8F0FE
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  text: {
    color: colors.textPrimary,
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
  }
});
