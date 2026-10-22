import React, { useEffect, useMemo } from "react";
import { StyleSheet, View, Text } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing
} from "react-native-reanimated";
import { AmountText } from "@/components/ui/AmountText";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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
  const rotationAngle = cumulativeShare * 360 - 90;
  const animatedShare = useSharedValue(0);

  useEffect(() => {
    animatedShare.value = withTiming(share, {
      duration: 700,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
    });
  }, [share]);

  const animatedProps = useAnimatedProps(() => {
    const currentStroke = animatedShare.value * circumference;
    return {
      strokeDasharray: `${currentStroke} ${circumference}`,
      opacity: isAnySelected ? (isSelected ? 1 : 0.25) : 1,
      strokeWidth: isSelected ? strokeWidth + 4 : strokeWidth,
    };
  });

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      r={radius}
      stroke={color}
      fill="none"
      rotation={rotationAngle}
      originX={cx}
      originY={cy}
      onPress={onPress}
      animatedProps={animatedProps}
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
  monthlySalary,
  loading = false,
  selectedCategoryId,
  onSelectCategory
}: CategoryDonutProps) {
  const size = 220;
  const center = size / 2;
  const strokeWidth = 16;
  const radius = (size / 2) - strokeWidth - 10;

  const activeSpentCategories = useMemo(
    () => data.filter((item) => item.amount > 0),
    [data]
  );

  const totalSpent = useMemo(
    () => activeSpentCategories.reduce((sum, item) => sum + item.amount, 0),
    [activeSpentCategories]
  );

  const segments = useMemo(() => {
    if (totalSpent === 0) return [];
    let accum = 0;
    return activeSpentCategories.map((cat) => {
      const share = cat.amount / totalSpent;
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
        <AmountText amount={displayedAmount} size="large" color={colors.textPrimary} />
        {selectedCategory ? (
          <Text style={styles.shareSub}>
            {totalSpent > 0 ? Math.round((selectedCategory.amount / totalSpent) * 100) : 0}% of total
          </Text>
        ) : (
          <View style={styles.indicatorContainer}>
            <View style={styles.pulse} />
            <Text style={styles.liveLabel}>Live overview</Text>
          </View>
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
    fontSize: 12,
    marginBottom: 2,
  },
  shareSub: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    marginTop: 2,
  },
  indicatorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  pulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.positive,
  },
  liveLabel: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: 11,
  },
  placeholderText: {
    color: colors.textDisabled,
    fontFamily: fontFamily.body,
    fontSize: 13,
  },
});
