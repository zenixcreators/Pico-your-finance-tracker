import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AmountText } from "@/components/ui/AmountText";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";
import { Text } from "react-native";

type CategoryDonutProps = {
  data: {
    id: string;
    name: string;
    amount: number;
    color: string;
  }[];
  loading?: boolean;
  label?: string;
  selectedCategoryId?: string | null;
  onSelectCategory?: (id: string | null) => void;
};

export function CategoryDonut({
  data,
  loading = false,
  label,
  selectedCategoryId,
  onSelectCategory
}: CategoryDonutProps) {
  const size = 220;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = useMemo(() => data.reduce((sum, item) => sum + item.amount, 0), [data]);
  let offset = 0;

  if (loading) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>Loading categories...</Text>
      </View>
    );
  }

  if (data.length === 0 || total === 0) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>No category spend yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.chartContainer}>
        <Svg accessibilityLabel="Category spending donut chart" height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            fill={colors.transparent}
            onPress={() => onSelectCategory?.(null)}
            r={radius}
            stroke={colors.bgElevated}
            strokeWidth={strokeWidth}
          />
          {data.map((item) => {
            const segment = (item.amount / total) * circumference;
            const dashOffset = offset;
            offset += segment;
            const isSelected = selectedCategoryId === item.id;
            const isDimmed = selectedCategoryId && !isSelected;

            return (
              <Circle
                cx={size / 2}
                cy={size / 2}
                fill={colors.transparent}
                key={item.id ?? item.name}
                onPress={() => onSelectCategory?.(isSelected ? null : item.id)}
                r={radius}
                rotation="-90"
                originX={size / 2}
                originY={size / 2}
                stroke={item.color}
                strokeDasharray={`${segment} ${circumference - segment}`}
                strokeDashoffset={-dashOffset}
                strokeLinecap="round"
                strokeWidth={isSelected ? strokeWidth + 6 : strokeWidth}
                opacity={isDimmed ? 0.3 : 1}
              />
            );
          })}
        </Svg>
        <View pointerEvents="none" style={styles.center}>
          <View style={styles.amountWrapper}>
            <AmountText
              adjustsFontSizeToFit
              amount={selectedCategoryId ? (data.find(d => d.id === selectedCategoryId)?.amount || total) : total}
              numberOfLines={1}
              size="large"
              style={styles.amount}
            />
          </View>
          <Text numberOfLines={1} style={styles.caption}>
            {selectedCategoryId ? (data.find(d => d.id === selectedCategoryId)?.name) : label}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm
  },
  chartContainer: {
    height: 220,
    position: "relative",
    width: 220
  },
  center: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    padding: 32,
    position: "absolute",
    right: 0,
    top: 0
  },
  amountWrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%"
  },
  amount: {
    textAlign: "center"
  },
  caption: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0,
    marginTop: 2,
    textAlign: "center"
  },
  state: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 220
  },
  stateText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0
  }
});
