import { useMemo } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";

type SpendingTrendProps = {
  transactions: { timestamp: string; amount: number }[];
  loading?: boolean;
  selectedMonth?: Date;
};

export function SpendingTrend({ transactions, loading = false, selectedMonth }: SpendingTrendProps) {
  const { width: windowWidth } = useWindowDimensions();
  const chartHeight = 120;
  const paddingY = 20;
  const chartWidth = Math.max(240, Math.min(420, windowWidth - 88));

  const data = useMemo(() => {
    const windowDate = selectedMonth ? new Date(selectedMonth) : new Date();
    const daysToShow = selectedMonth ? new Date(windowDate.getFullYear(), windowDate.getMonth() + 1, 0).getDate() : 30;

    const dates = [...Array(daysToShow)].map((_, i) => {
      const d = new Date(windowDate.getFullYear(), windowDate.getMonth(), selectedMonth ? i + 1 : windowDate.getDate() - (daysToShow - 1 - i));
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    });

    return dates.map((date) => {
      const amount = transactions
        .filter((tx) => tx.timestamp && tx.timestamp.includes(date))
        .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
      return { date, amount };
    });
  }, [transactions, selectedMonth]);

  const maxAmount = useMemo(() => {
    const actualMax = Math.max(...data.map((d) => d.amount));
    return actualMax > 0 ? actualMax : 1000;
  }, [data]);

  const points = useMemo(() => {
    return data.map((d, i) => {
      const x = data.length > 1 ? (i / (data.length - 1)) * chartWidth : chartWidth / 2;
      const y = chartHeight - (d.amount / maxAmount) * (chartHeight - paddingY * 2) - paddingY;
      return { x, y, amount: d.amount };
    });
  }, [chartWidth, data, maxAmount]);

  const barWidth = Math.max(2, (chartWidth / Math.max(data.length, 1)) - 2);

  if (loading) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLead}>
          <View style={styles.activeIndicator} />
          <Text style={styles.eyebrow}>Activity volume</Text>
        </View>
        <View style={styles.titleRow}>
            <Text style={styles.title}>Spending Activity</Text>
            <View style={styles.badge}>
                <Text style={styles.badgeText}>{selectedMonth ? 'Monthly' : '30 days'}</Text>
            </View>
        </View>
      </View>

      <View style={styles.chartArea}>
        <Svg height={chartHeight} width={chartWidth}>
          {[0, 0.5, 1].map((p, i) => (
             <Path
                key={`grid-${i}`}
                d={`M 0 ${p * chartHeight} L ${chartWidth} ${p * chartHeight}`}
                stroke={colors.borderSubtle}
                strokeWidth="0.5"
                strokeDasharray="2 4"
             />
          ))}

          {points.map((p, i) => (
              <Rect
                key={`bar-${i}`}
                x={p.x - barWidth / 2}
                y={p.y}
                width={barWidth}
                height={chartHeight - p.y}
                fill={p.amount > 0 ? colors.primary : colors.bgMuted}
                rx={1}
              />
          ))}
        </Svg>
      </View>

      <View style={styles.footer}>
        <Text style={styles.timestamp}>{selectedMonth ? '1st' : '30 days ago'}</Text>
        <Text style={styles.timestamp}>Today</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl
  },
  headerLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary
  },
  eyebrow: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.bgMuted,
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  badgeText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 12
  },
  chartArea: {
    height: 120,
    width: "100%",
    alignItems: 'center',
    justifyContent: 'center'
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.lg,
  },
  timestamp: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 12,
  }
});
