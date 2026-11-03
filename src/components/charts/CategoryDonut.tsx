import React, { useMemo } from "react";
import { StyleSheet, View, Text } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { AmountText } from "@/components/ui/AmountText";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type DonutSegmentProps = {
  cx: number;
  cy: number;
  radius: number;
  strokeWidth: number;
  share: number;
  cumulativeShare: number;
  color: string;
  isSelected: boolean;
  isAnySelected: boolean;
  onPress: () => void;
};

function DonutSegment({
  cx,
  cy,
  radius,
  strokeWidth,
  share,
  cumulativeShare,
  color,
  isSelected,
  isAnySelected,
  onPress
}: DonutSegmentProps) {
  const circumference = 2 * Math.PI * radius;

  return (
    <Circle
      cx={cx}
      cy={cy}
      r={radius}
      fill="none"
      stroke={color}
      strokeLinecap="round"
      rotation="-90"
      originX={cx}
      originY={cy}
      strokeDasharray={`${share * circumference} ${circumference - share * circumference}`}
      strokeDashoffset={-cumulativeShare * circumference}
      strokeWidth={isSelected ? strokeWidth + 4 : strokeWidth}
      opacity={isAnySelected ? (isSelected ? 1 : 0.25) : 1}
      onPress={onPress}
    />
  );
}

type CategoryDonutProps = {
  data: {
    id: string;
    name: string;
    amount: number;
    color: string;
    monthlyBudget: number;
  }[];
  monthlyBudget?: number;
  monthlySalary?: number;
  loading?: boolean;
  selectedCategoryId?: string | null;
  onSelectCategory?: (id: string | null) => void;
};

export function CategoryDonut({
  data,
  loading = false,
  selectedCategoryId,
  onSelectCategory
}: CategoryDonutProps) {
  const size = 180;
  const center = size / 2;
  const strokeWidth = 14;
  const radius = (size / 2) - strokeWidth - 8;

  const activeSpentCategories = useMemo(
    () => data.filter((item) => item.amount > 0),
    [data]
  );

  const totalSpent = useMemo(
    () => activeSpentCategories.reduce((sum, item) => sum + item.amount, 0),
    [activeSpentCategories]
  );

  const segments = useMemo(() => {
    if (totalSpent === 0 || activeSpentCategories.length === 0) return [];

    const count = activeSpentCategories.length;
    const MIN_SHARE = 0.035;
    const rawShares = activeSpentCategories.map(c => c.amount / totalSpent);

    let adjustedShares = [...rawShares];
    const smallIndices: number[] = [];
    let smallSum = 0;

    rawShares.forEach((s, idx) => {
      if (s < MIN_SHARE) {
        smallIndices.push(idx);
        smallSum += s;
      }
    });

    if (smallIndices.length > 0 && smallIndices.length < count) {
      const minNeededTotal = smallIndices.length * MIN_SHARE;
      const extraNeeded = minNeededTotal - smallSum;
      const largeSum = 1 - smallSum;

      if (largeSum > extraNeeded) {
        adjustedShares = rawShares.map((s) => {
          if (s < MIN_SHARE) return MIN_SHARE;
          return s - (extraNeeded * (s / largeSum));
        });
      }
    }

    let accum = 0;
    return activeSpentCategories.map((cat, idx) => {
      const share = adjustedShares[idx];
      const cumulativeShare = accum;
      accum += share;
      return {
        ...cat,
        share,
        cumulativeShare,
      };
    });
  }, [activeSpentCategories, totalSpent]);

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? data.find((c) => c.id === selectedCategoryId) : null),
    [data, selectedCategoryId]
  );

  const displayedAmount = selectedCategory ? selectedCategory.amount : totalSpent;

  if (loading) {
    return (
      <View style={styles.chartContainer}>
        <Svg height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={colors.bgMuted}
            strokeWidth={strokeWidth}
            fill="none"
          />
        </Svg>
        <View style={styles.center}>
          <Text style={styles.placeholderText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.chartContainer}>
      <Svg height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.bgMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />

        <G>
          {segments.map((item) => (
            <DonutSegment
              key={item.id}
              cx={center}
              cy={center}
              radius={radius}
              strokeWidth={strokeWidth}
              share={item.share}
              cumulativeShare={item.cumulativeShare}
              color={item.color}
              isSelected={selectedCategoryId === item.id}
              isAnySelected={!!selectedCategoryId}
              onPress={() => onSelectCategory?.(selectedCategoryId === item.id ? null : item.id)}
            />
          ))}
        </G>
      </Svg>

      <View pointerEvents="none" style={styles.center}>
        <Text style={styles.eyebrow}>
          {selectedCategory ? selectedCategory.name : "Total spent"}
        </Text>
        <AmountText amount={displayedAmount} size="medium" color={colors.textPrimary} />
        {selectedCategory && (
          <Text style={styles.shareSub}>
            {totalSpent > 0 ? Math.round((selectedCategory.amount / totalSpent) * 100) : 0}% of total
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
  },
  eyebrow: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 11,
    marginBottom: 2,
  },
  shareSub: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 10,
    marginTop: 2,
  },
  placeholderText: {
    color: colors.textDisabled,
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
});
