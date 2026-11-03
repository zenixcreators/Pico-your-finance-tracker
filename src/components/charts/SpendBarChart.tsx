import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, Dimensions, Pressable } from "react-native";
import Svg, { G, Path, Defs, Filter, FeDropShadow, Rect, Circle, Line, LinearGradient, Stop, Text as SvgText } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing,
  withDelay,
  FadeIn,
  FadeOut,
} from "react-native-reanimated";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { radius } from "@/theme/spacing";

const AnimatedPath = Animated.createAnimatedComponent(Path);

type SpendPoint = {
  day: string;
  fullDate: string;
  amount: number;
  transactions: number;
  percentageOfLimit: number;
  dominantColor?: string;
  dominantIcon?: string;
};

type SpendBarChartProps = {
  data: SpendPoint[];
  loading?: boolean;
  dailyLimit: number;
  onBarSelect?: (day: string | null) => void;
};

const SCREEN_WIDTH = Dimensions.get("window").width;
const HORIZONTAL_PADDING = 24;
const CHART_CONTAINER_WIDTH = SCREEN_WIDTH - HORIZONTAL_PADDING * 2;
const CHART_INNER_PADDING = 16;
const CHART_WIDTH = CHART_CONTAINER_WIDTH - CHART_INNER_PADDING * 2;

function makeTopRoundedPath(x: number, y: number, width: number, height: number, radius: number): string {
  "worklet";
  if (height <= 0 || width <= 0) return "";
  const r = Math.min(radius, width / 2, height);
  const right = x + width;
  const bottom = y + height;

  return `M ${x} ${bottom} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} L ${right - r} ${y} Q ${right} ${y} ${right} ${y + r} L ${right} ${bottom} Z`;
}

function AnimatedBar({
  x,
  width,
  height,
  index,
  isSelected,
  amount,
  dailyLimit,
  dominantColor,
  usableHeight,
  topPadding,
  onPress,
}: {
  x: number;
  width: number;
  height: number;
  index: number;
  isSelected: boolean;
  amount: number;
  dailyLimit: number;
  dominantColor?: string;
  usableHeight: number;
  topPadding: number;
  onPress: () => void;
}) {
  const loadProgress = useSharedValue(0);

  useEffect(() => {
    loadProgress.value = withDelay(
      index * 40,
      withTiming(1, { duration: 450, easing: Easing.out(Easing.quad) })
    );
  }, [index]);

  const isOverBudget = dailyLimit > 0 && amount > dailyLimit;
  const fillColor = isOverBudget ? colors.negative : (dominantColor || colors.primary);

  const trackPath = useMemo(
    () => makeTopRoundedPath(x, topPadding, width, usableHeight, 6),
    [x, topPadding, width, usableHeight]
  );

  const animatedProps = useAnimatedProps(() => {
    "worklet";
    const targetHeight = Math.max(height * loadProgress.value, amount === 0 ? 0 : 4);
    const targetY = topPadding + usableHeight - targetHeight;
    const fillPath = makeTopRoundedPath(x, targetY, width, targetHeight, 6);

    return {
      d: fillPath,
      fill: fillColor,
      opacity: isSelected ? 1 : 0.85,
    };
  });

  return (
    <G onPress={onPress}>
      <Path d={trackPath} fill={colors.bgMuted} />
      {amount > 0 && <AnimatedPath animatedProps={animatedProps} />}
    </G>
  );
}

export function SpendBarChart({ data, loading = false, dailyLimit, onBarSelect }: SpendBarChartProps) {
  const { settings } = useMoneyStore();
  const currencySymbol = settings?.currency || "₹";
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const chartHeight = 130;
  const topPadding = 12;
  const bottomPadding = 8;
  const usableHeight = chartHeight - topPadding - bottomPadding;

  const maxWeekSpend = useMemo(() => Math.max(...data.map((item) => item.amount), 0), [data]);
  const weekTotal = useMemo(() => data.reduce((sum, item) => sum + item.amount, 0), [data]);
  const maxAmount = useMemo(() => {
    return maxWeekSpend > 0 ? maxWeekSpend : (dailyLimit || 1);
  }, [maxWeekSpend, dailyLimit]);

  const todayName = useMemo(() => new Date().toLocaleDateString("en-IN", { weekday: "short" }), []);

  const slotWidth = CHART_WIDTH / 7;
  const barWidth = slotWidth * 0.65;
  const sideMargin = (slotWidth - barWidth) / 2;

  if (loading || data.length === 0) return null;

  const hasData = data.some((item) => item.amount > 0);
  const selectedData = selectedIdx !== null ? data[selectedIdx] : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.subtitle}>Weekly summary</Text>
          <Text style={styles.title}>Weekly Spending</Text>
        </View>
        <Animated.View
          key={selectedData ? `sel_${selectedIdx}` : "week_total"}
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(200)}
          style={styles.pillBadge}
        >
          <Text style={styles.pillBadgeText}>
            {selectedData
              ? `${selectedData.day}: ${currencySymbol}${selectedData.amount.toLocaleString("en-IN")}`
              : `${currencySymbol}${weekTotal.toLocaleString("en-IN")} Total`}
          </Text>
        </Animated.View>
      </View>

      {!hasData ? (
        <View style={styles.emptyChartContainer}>
          <Svg height={165} width={CHART_WIDTH}>
            <G>
              {/* 6 Vertical Dashed Gridlines */}
              {[1, 2, 3, 4, 5, 6].map((i) => {
                const lineX = sideMargin + i * slotWidth;
                return (
                  <Line
                    key={`grid-${i}`}
                    x1={lineX}
                    y1={10}
                    x2={lineX}
                    y2={158}
                    stroke={colors.borderSubtle}
                    strokeWidth={1}
                    strokeDasharray="2,4"
                  />
                );
              })}

              {/* Solid Bottom Baseline */}
              <Line
                x1={8}
                y1={164}
                x2={CHART_WIDTH - 8}
                y2={164}
                stroke={colors.borderSubtle}
                strokeWidth={1}
              />
            </G>
          </Svg>

          {/* Centered Empty State Content */}
          <View style={styles.emptyContentCenter}>
            <View style={styles.emptyBadgeCircle}>
              <Ionicons name="stats-chart" size={22} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No spending recorded yet</Text>
            <Text style={styles.emptySubtitle}>
              {"Your spending activity will appear\nhere automatically."}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.chartWrapper}>
          <Svg height={chartHeight} width={CHART_WIDTH}>
            <Defs>
              <Filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                <FeDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity="0.1" />
              </Filter>
            </Defs>

            <G>
              {data.map((item, index) => {
                const height = (item.amount / maxAmount) * usableHeight;
                const x = index * slotWidth + sideMargin;

                return (
                  <AnimatedBar
                    key={item.day}
                    amount={item.amount}
                    dailyLimit={dailyLimit}
                    dominantColor={item.dominantColor}
                    height={height}
                    index={index}
                    isSelected={selectedIdx === index}
                    topPadding={topPadding}
                    usableHeight={usableHeight}
                    width={barWidth}
                    x={x}
                    onPress={() => {
                      const newIdx = selectedIdx === index ? null : index;
                      setSelectedIdx(newIdx);
                      onBarSelect?.(newIdx !== null ? data[newIdx].fullDate : null);
                    }}
                  />
                );
              })}
            </G>
          </Svg>
        </View>
      )}

      <View style={styles.footer}>
        {data.map((item, idx) => {
          const isToday = item.day === todayName;
          const showIcon = item.amount > 0 && item.dominantIcon;
          return (
            <Pressable
              key={item.day}
              onPress={() => {
                const newIdx = selectedIdx === idx ? null : idx;
                setSelectedIdx(newIdx);
                onBarSelect?.(newIdx !== null ? data[newIdx].fullDate : null);
              }}
              style={[styles.labelWrapper, { width: slotWidth }]}
            >
              {showIcon ? (
                <Ionicons
                  name={item.dominantIcon as any}
                  size={14}
                  color={item.dominantColor || colors.textSecondary}
                />
              ) : (
                <View style={styles.emptyIconSpacer} />
              )}
              <Text
                style={[
                  styles.dayLabel,
                  isToday && styles.todayLabel,
                  selectedIdx === idx && styles.selectedDayLabel,
                ]}
              >
                {item.day[0]}
              </Text>
              {isToday && <View style={styles.todayDot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: 16,
    fontWeight: "500",
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 12,
    marginBottom: 2,
  },
  pillBadge: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pillBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  chartWrapper: {
    height: 130,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyChartContainer: {
    height: 165,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  emptyContentCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  emptyBadgeCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 16,
  },
  dashedBaseline: {
    position: "absolute",
    bottom: 20,
    left: 10,
    right: 10,
    height: 1,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: "dashed",
  },
  emptyChartText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textDisabled,
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  labelWrapper: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  emptyIconSpacer: {
    height: 14,
  },
  dayLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textDisabled,
    textAlign: "center",
  },
  todayLabel: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium,
  },
  selectedDayLabel: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    marginTop: 1,
  },
});
