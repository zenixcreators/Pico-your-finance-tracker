import React, { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  useReducedMotion,
} from "react-native-reanimated";

import { CategoryBreakdown } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type CategoryStatusInfo = {
  ratio: number;
  percent: number;
  ringColor: string;
  statusText: string | null;
  statusColor: string;
  accessibilityText: string;
};

export function getCategoryStatusInfo(item: CategoryBreakdown): CategoryStatusInfo {
  const amount = Number(item.amount) || 0;
  const budget = Number(item.monthlyBudget) || 0;
  const formattedAmount = "₹" + Math.round(amount).toLocaleString("en-IN");

  if (!budget || budget <= 0) {
    return {
      ratio: 0,
      percent: 0,
      ringColor: "#1A73E8",
      statusText: null,
      statusColor: "#5F6368",
      accessibilityText: `${item.name}, ${formattedAmount} spent, no budget set`,
    };
  }

  if (amount <= 0) {
    const budgetFormatted = "₹" + Math.round(budget).toLocaleString("en-IN");
    return {
      ratio: 0,
      percent: 0,
      ringColor: "#1A73E8",
      statusText: `of ${budgetFormatted}`,
      statusColor: "#5F6368",
      accessibilityText: `${item.name}, ₹0 spent of ${budgetFormatted} budget, 0 percent`,
    };
  }

  const ratio = amount / budget;
  const percent = Math.round(ratio * 100);

  if (ratio < 0.8) {
    const budgetFormatted = "₹" + Math.round(budget).toLocaleString("en-IN");
    return {
      ratio,
      percent,
      ringColor: "#1A73E8",
      statusText: `of ${budgetFormatted}`,
      statusColor: "#5F6368",
      accessibilityText: `${item.name}, ${formattedAmount} spent of ${budgetFormatted} budget, ${percent} percent`,
    };
  }

  if (ratio < 1.0) {
    const remaining = Math.max(0, Math.round(budget - amount));
    const remainingFormatted = "₹" + remaining.toLocaleString("en-IN");
    const budgetFormatted = "₹" + Math.round(budget).toLocaleString("en-IN");
    return {
      ratio,
      percent,
      ringColor: "#F9AB00",
      statusText: `${remainingFormatted} left`,
      statusColor: "#8A5300", // Rule 6: 80-99% status text color #8A5300
      accessibilityText: `${item.name}, ${formattedAmount} spent of ${budgetFormatted} budget, ${percent} percent, ${remainingFormatted} left`,
    };
  }

  const over = Math.round(amount - budget);
  const overFormatted = "Over ₹" + over.toLocaleString("en-IN");
  const budgetFormatted = "₹" + Math.round(budget).toLocaleString("en-IN");
  return {
    ratio,
    percent,
    ringColor: "#D93025",
    statusText: overFormatted,
    statusColor: "#A50E0E", // Rule 6: over budget status text color #A50E0E
    accessibilityText: `${item.name}, ${formattedAmount} spent of ${budgetFormatted} budget, ${percent} percent, ${overFormatted}`,
  };
}

export type SelectTopCategoriesResult = {
  topCategories: CategoryBreakdown[];
  extraCount: number;
  hasMore: boolean;
  hasAnySpend: boolean;
};

export function selectTopCategories(
  categoryBreakdown: CategoryBreakdown[]
): SelectTopCategoriesResult {
  const all = categoryBreakdown || [];
  const totalCount = all.length;

  if (totalCount === 0) {
    return {
      topCategories: [],
      extraCount: 0,
      hasMore: false,
      hasAnySpend: false,
    };
  }

  // Active spending categories
  const active = all.filter((item) => (Number(item.amount) || 0) > 0);
  const hasAnySpend = active.length > 0;

  if (!hasAnySpend) {
    return {
      topCategories: [],
      extraCount: 0,
      hasMore: false,
      hasAnySpend: false,
    };
  }

  // Order active spending categories
  const over100: CategoryBreakdown[] = [];
  const warn80: CategoryBreakdown[] = [];
  const restActive: CategoryBreakdown[] = [];

  active.forEach((item) => {
    const amount = Number(item.amount) || 0;
    const budget = Number(item.monthlyBudget) || 0;
    if (budget > 0) {
      const ratio = amount / budget;
      if (ratio >= 1.0) {
        over100.push(item);
        return;
      }
      if (ratio >= 0.8) {
        warn80.push(item);
        return;
      }
    }
    restActive.push(item);
  });

  const sortBySpend = (a: CategoryBreakdown, b: CategoryBreakdown) =>
    (Number(b.amount) || 0) - (Number(a.amount) || 0);

  over100.sort(sortBySpend);
  warn80.sort(sortBySpend);
  restActive.sort(sortBySpend);

  const activeSorted = [...over100, ...warn80, ...restActive];

  // Zero-spend categories (preferring those with budget, preserving list order)
  const zeroSpend = all.filter((item) => (Number(item.amount) || 0) <= 0);
  const zeroWithBudget = zeroSpend.filter(
    (item) => Number(item.monthlyBudget) > 0
  );
  const zeroNoBudget = zeroSpend.filter(
    (item) => !item.monthlyBudget || Number(item.monthlyBudget) <= 0
  );
  const zeroSorted = [...zeroWithBudget, ...zeroNoBudget];

  // Combine and fill up to 4
  const combined = [...activeSorted, ...zeroSorted];
  const topCategories = combined.slice(0, 4);
  const extraCount = Math.max(0, totalCount - topCategories.length);

  return {
    topCategories,
    extraCount,
    hasMore: extraCount > 0,
    hasAnySpend: true,
  };
}

type RingProps = {
  iconName: string;
  iconColor: string;
  ratio: number;
  ringColor: string;
  hasBudget: boolean;
};

function CategoryAdaptiveRing({
  iconName,
  iconColor,
  ratio,
  ringColor,
  hasBudget,
}: RingProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  const ringRadius = 18;
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * ringRadius;

  const targetFraction = hasBudget ? Math.min(1.0, Math.max(0.04, ratio)) : 0;

  useEffect(() => {
    if (reduceMotion) {
      progress.value = targetFraction;
    } else {
      progress.value = 0;
      progress.value = withTiming(targetFraction, {
        duration: 400,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [targetFraction, reduceMotion]);

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = circumference * (1 - progress.value);
    return {
      strokeDashoffset,
    };
  });

  return (
    <View style={styles.ringContainer}>
      <Svg width={44} height={44} viewBox="0 0 44 44">
        {/* Track circle */}
        <Circle
          cx={22}
          cy={22}
          r={ringRadius}
          stroke="#E8EAED"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress Arc */}
        {hasBudget && (
          <AnimatedCircle
            cx={22}
            cy={22}
            r={ringRadius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            animatedProps={animatedProps}
            strokeLinecap="round"
            origin="22, 22"
            rotation="-90"
          />
        )}
      </Svg>
      <View style={styles.iconOverlay}>
        <Ionicons name={iconName as any} size={18} color={iconColor} />
      </View>
    </View>
  );
}

function VerticalRingTile({
  item,
  isSelected,
  onPress,
}: {
  item: CategoryBreakdown;
  isSelected: boolean;
  onPress: () => void;
}) {
  const statusInfo = getCategoryStatusInfo(item);
  const isZeroSpend = (Number(item.amount) || 0) <= 0;
  const amountFormatted = isZeroSpend
    ? "₹0"
    : "₹" + Math.round(item.amount).toLocaleString("en-IN");

  const effectiveIconColor = isZeroSpend
    ? item.color || colors.primary
    : statusInfo.ratio >= 1.0
    ? "#D93025"
    : statusInfo.ratio >= 0.8
    ? "#F9AB00"
    : item.color || colors.primary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={statusInfo.accessibilityText}
      android_ripple={{ color: "rgba(26, 115, 232, 0.12)" }}
      style={({ pressed }) => [
        styles.verticalTile,
        isSelected && styles.cardSelected,
        pressed && !isSelected && styles.pressed,
      ]}
    >
      <CategoryAdaptiveRing
        iconName={item.emoji}
        iconColor={effectiveIconColor}
        ratio={statusInfo.ratio}
        ringColor={statusInfo.ringColor}
        hasBudget={!isZeroSpend && !!item.monthlyBudget && item.monthlyBudget > 0}
      />
      <Text style={styles.vName} numberOfLines={1} ellipsizeMode="tail">
        {item.name}
      </Text>
      <Text
        style={[styles.vAmount, isZeroSpend && styles.vAmountZero]}
        numberOfLines={1}
      >
        {amountFormatted}
      </Text>
      {statusInfo.statusText ? (
        <Text
          style={[styles.vStatus, { color: statusInfo.statusColor }]}
          numberOfLines={1}
        >
          {statusInfo.statusText}
        </Text>
      ) : null}
    </Pressable>
  );
}

type CategoryBreakdownGridProps = {
  categoryBreakdown: CategoryBreakdown[];
  selectedCategoryId?: string | null;
  onSelectCategory?: (categoryId: string) => void;
};

export function CategoryBreakdownGrid({
  categoryBreakdown,
  selectedCategoryId,
  onSelectCategory,
}: CategoryBreakdownGridProps) {
  const navigation = useNavigation<any>();
  const { topCategories, extraCount, hasAnySpend } =
    selectTopCategories(categoryBreakdown);

  if (!hasAnySpend || topCategories.length === 0) {
    const defaultPlaceholderCats: CategoryBreakdown[] = [
      { id: "food", name: "Food", emoji: "fast-food-outline", amount: 0, monthlyBudget: 0, color: "#EA4335", percentage: 0, previousWeekAmount: 0 },
      { id: "grocery", name: "Grocery", emoji: "cart-outline", amount: 0, monthlyBudget: 0, color: "#34A853", percentage: 0, previousWeekAmount: 0 },
      { id: "travel", name: "Travel", emoji: "car-outline", amount: 0, monthlyBudget: 0, color: "#4285F4", percentage: 0, previousWeekAmount: 0 },
      { id: "shopping", name: "Shopping", emoji: "bag-handle-outline", amount: 0, monthlyBudget: 0, color: "#FBBC04", percentage: 0, previousWeekAmount: 0 },
    ];

    const displayPlaceholder = (categoryBreakdown && categoryBreakdown.length >= 4)
      ? categoryBreakdown.slice(0, 4)
      : defaultPlaceholderCats;

    return (
      <View style={styles.gridContainer}>
        <View style={styles.verticalRow}>
          {displayPlaceholder.map((item) => (
            <VerticalRingTile
              key={item.id}
              item={item}
              isSelected={selectedCategoryId === item.id}
              onPress={() => onSelectCategory?.(item.id)}
            />
          ))}
        </View>
        <Text style={styles.emptyHintText}>Categories update automatically as you spend</Text>
      </View>
    );
  }

  const moreLabel =
    extraCount === 1 ? "1 more category" : `${extraCount} more categories`;

  return (
    <View style={styles.gridContainer}>
      <View style={styles.verticalRow}>
        {topCategories.map((item) => (
          <VerticalRingTile
            key={item.id}
            item={item}
            isSelected={selectedCategoryId === item.id}
            onPress={() => onSelectCategory?.(item.id)}
          />
        ))}
      </View>

      {/* Full-width Tonal Row for Extra Categories */}
      {extraCount > 0 && (
        <Pressable
          onPress={() => navigation.navigate("Explore")}
          style={({ pressed }) => [styles.moreRow, pressed && styles.pressed]}
          android_ripple={{ color: "rgba(26, 115, 232, 0.12)" }}
        >
          <Text style={styles.moreText}>{moreLabel}</Text>
          <Ionicons name="chevron-forward" size={16} color="#1A73E8" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    gap: 12,
  },
  verticalRow: {
    flexDirection: "row",
    gap: 10,
  },
  verticalTile: {
    flex: 1,
    maxWidth: 100,
    minHeight: 115,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DADCE0",
    paddingVertical: 20,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  cardSelected: {
    backgroundColor: "#E8F0FE",
  },
  pressed: {
    opacity: 0.88,
  },
  ringContainer: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  vName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: "#202124",
    marginTop: 6, // 6px below ring
  },
  vAmount: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: "#202124",
    fontVariant: ["tabular-nums"],
  },
  vAmountZero: {
    color: "#9AA0A6", // Amount "₹0" in #9AA0A6
  },
  vStatus: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
  },
  moreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#E8F0FE",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  moreText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13, // 13px Medium #1A73E8
    color: "#1A73E8",
  },
  emptyContainer: {
    paddingVertical: 8,
  },
  emptyText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: "#5F6368",
  },
  emptyHintText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: "#5F6368",
    textAlign: "center",
    marginTop: 2,
  },
});
