import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path, Polyline } from "react-native-svg";

import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type SpendingTrendProps = {
  transactions: { timestamp: string; amount: number }[];
  loading?: boolean;
};

export function SpendingTrend({ transactions, loading = false }: SpendingTrendProps) {
  const chartHeight = 120;
  const chartWidth = 320;
  const padding = 10;

  const data = useMemo(() => {
    const last30Days = [...Array(30)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      return d.toISOString().split("T")[0];
    });

    const dailyTotals = last30Days.map((date) => {
      const amount = transactions
        .filter((tx) => tx.timestamp.startsWith(date))
        .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
      return { date, amount };
    });

    return dailyTotals;
  }, [transactions]);

  const maxAmount = Math.max(...data.map((d) => d.amount), 1);
  const points = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * (chartWidth - padding * 2) + padding;
      const y = chartHeight - (d.amount / maxAmount) * (chartHeight - padding * 2) - padding;
      return `${x},${y}`;
    })
    .join(" ");

  if (loading) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>30-Day Trend</Text>
        <View style={styles.redDot} />
      </View>
      <View style={styles.chartWrapper}>
        <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          <Polyline
            fill="none"
            points={points}
            stroke={colors.ink}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <View style={styles.footer}>
        <Text style={styles.label}>30 days ago</Text>
        <Text style={styles.label}>Today</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.md
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.md
  },
  redDot: {
    backgroundColor: "#FF0000",
    borderRadius: 2,
    height: 4,
    width: 4
  },
  chartWrapper: {
    height: 120,
    justifyContent: "center",
    width: "100%"
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs
  }
});
