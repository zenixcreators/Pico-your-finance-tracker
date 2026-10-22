import { useEffect, useState } from "react";
import { Text, TextProps, StyleSheet, View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedReaction,
  withTiming,
  Easing,
  runOnJS
} from "react-native-reanimated";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type AmountTextProps = TextProps & {
  amount: number;
  size?: "small" | "medium" | "large" | "display";
  color?: string;
  showSign?: boolean;
  ignorePrivacy?: boolean;
};

const sizeMap = {
  small: { main: 14, decimal: 11, spacing: 1 },
  medium: { main: 16, decimal: 12, spacing: 1 },
  large: { main: 22, decimal: 15, spacing: 2 },
  display: { main: 36, decimal: 22, spacing: 3 }
} as const;

export function AmountText({
  amount,
  size = "medium",
  color = colors.textPrimary,
  showSign = false,
  ignorePrivacy = false,
  style,
  ...props
}: AmountTextProps) {
  const { settings } = useMoneyStore();
  const isPrivate = settings?.privacyMode && !ignorePrivacy;

  const targetValue = Math.abs(amount);
  const animatedVal = useSharedValue(targetValue);
  const [displayValue, setDisplayValue] = useState(targetValue);

  useEffect(() => {
    animatedVal.value = withTiming(targetValue, {
      duration: 300,
      easing: Easing.out(Easing.quad),
    });
  }, [targetValue]);

  useAnimatedReaction(
    () => animatedVal.value,
    (current) => {
      runOnJS(setDisplayValue)(current);
    },
    [targetValue]
  );

  const sign = showSign && amount > 0 ? "+" : amount < 0 ? "-" : "";
  const config = sizeMap[size];

  if (isPrivate) {
    return (
      <Text
        style={[
          {
            color,
            fontFamily: fontFamily.monoBold,
            fontSize: config.main,
            letterSpacing: 2,
            fontVariant: ["tabular-nums"]
          },
          style
        ]}
      >
        ••••••
      </Text>
    );
  }

  const formattedStr = displayValue.toFixed(2);
  const [integer, decimal] = formattedStr.split(".");
  const formattedInteger = new Intl.NumberFormat("en-IN").format(parseInt(integer, 10) || 0);
  const currencySymbol = settings?.currency || "₹";

  return (
    <View style={styles.container}>
      {/* Distinctive Bold Monetary Integer using JetBrains Mono Bold */}
      <Text
        {...props}
        style={[
          {
            color,
            fontFamily: fontFamily.monoBold,
            fontSize: config.main,
            letterSpacing: size === "display" ? -0.5 : -0.2,
            fontVariant: ["tabular-nums"],
            includeFontPadding: false,
          },
          style
        ]}
      >
        {sign}{currencySymbol}{formattedInteger}
      </Text>

      {/* Decimal component in regular mono */}
      <Text
        style={[
          {
            color: color === colors.textPrimary ? colors.textSecondary : color,
            fontFamily: fontFamily.mono,
            fontSize: config.decimal,
            fontVariant: ["tabular-nums"],
            opacity: 0.85,
            marginBottom: config.spacing,
            marginLeft: 1,
            includeFontPadding: false,
          },
          style
        ]}
      >
        .{decimal}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  }
});
