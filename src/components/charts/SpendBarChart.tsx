import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { G, Rect, Text as SvgText } from "react-native-svg";
import Animated, { FadeIn, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { AmountText } from "@/components/ui/AmountText";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

const AnimatedRect = Animated.createAnimatedComponent(Rect);

type SpendPoint = {
  day: string;
  amount: number;
};

type SpendBarChartProps = {
  data: SpendPoint[];
  loading?: boolean;
};

function AnimatedBar({
  x,
  y,
  width,
  height,
  index
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  index: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 100, withTiming(1, { duration: 600 }));
  }, [index, progress]);

  const animatedProps = useAnimatedProps(() => {
    const currentHeight = height * progress.value;

    return {
      height: currentHeight,
      y: y + height - currentHeight
    };
  });

  return (
    <AnimatedRect
      animatedProps={animatedProps}
      fill={colors.ink}
      opacity={1}
      rx={6}
      width={width}
      x={x}
    />
  );
}

export function SpendBarChart({ data, loading = false }: SpendBarChartProps) {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const chart = { width: 320, height: 180, top: 18, bottom: 28, left: 8, right: 8 };
  const maxAmount = useMemo(() => Math.max(...data.map((item) => item.amount), 1), [data]);
  const barSlot = (chart.width - chart.left - chart.right) / Math.max(data.length, 1);
  const barWidth = 18;

  useEffect(() => {
    if (selectedIndex === -1 && data.length > 0) {
      setSelectedIndex(data.length - 1);
    }
  }, [data, selectedIndex]);

  if (loading) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>Loading weekly spend...</Text>
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>No weekly spend yet.</Text>
      </View>
    );
  }

  const selected = data[selectedIndex] || data[data.length - 1] || { day: "", amount: 0 };

  return (
    <View style={styles.wrapper}>
      <Animated.View entering={FadeIn.duration(160)} style={styles.tooltip}>
        <AmountText amount={selected.amount} size="small" />
      </Animated.View>
      <Svg accessibilityLabel="Weekly spending bar chart" height={chart.height} width="100%" viewBox={`0 0 ${chart.width} ${chart.height}`}>
        <G>
          {data.map((item, index) => {
            const usableHeight = chart.height - chart.top - chart.bottom;
            const height = (item.amount / maxAmount) * usableHeight;
            const x = chart.left + index * barSlot + (barSlot - barWidth) / 2;
            const y = chart.top + usableHeight - height;

            return (
              <G key={item.day}>
                <AnimatedBar height={height} index={index} width={barWidth} x={x} y={y} />
                <SvgText
                  fill={colors.textSecondary}
                  fontFamily={fontFamily.body}
                  fontSize={11}
                  textAnchor="middle"
                  x={x + barWidth / 2}
                  y={chart.height - 6}
                >
                  {item.day}
                </SvgText>
              </G>
            );
          })}
        </G>
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {data.map((item, index) => (
          <Pressable
            accessibilityLabel={`Select ${item.day} spend`}
            accessibilityRole="button"
            key={item.day}
            onPress={() => setSelectedIndex(index)}
            style={[
              styles.hitArea,
              {
                left: `${(index / data.length) * 100}%`,
                width: `${100 / data.length}%`
              }
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    minHeight: 212
  },
  tooltip: {
    alignSelf: "center",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs
  },
  hitArea: {
    bottom: 0,
    position: "absolute",
    top: 36
  },
  state: {
    alignItems: "center",
    minHeight: 180,
    justifyContent: "center"
  },
  stateText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0
  }
});
