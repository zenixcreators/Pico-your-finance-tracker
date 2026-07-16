import { Text, TextProps } from "react-native";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { fontFamily, fontSize } from "@/theme/typography";

type AmountTextProps = TextProps & {
  amount: number;
  size?: "small" | "medium" | "large" | "display";
  color?: string;
  showSign?: boolean;
  ignorePrivacy?: boolean;
};

const sizeMap = {
  small: fontSize.body,
  medium: fontSize.lg,
  large: fontSize.amount,
  display: fontSize.display
} as const;

const formatAmount = (amount: number, showSign: boolean): string => {
  const value = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  }).format(Math.abs(amount));
  const sign = showSign && amount > 0 ? "+" : amount < 0 ? "-" : "";

  return `${sign}₹${value}`;
};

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
  const isPrivate = settings.privacyMode && !ignorePrivacy;

  return (
    <Text
      {...props}
      style={[
        {
          color,
          fontFamily: size === "display" || size === "large" ? fontFamily.monoBold : fontFamily.mono,
          fontSize: sizeMap[size],
          letterSpacing: 0
        },
        style
      ]}
    >
      {isPrivate ? "••••••" : formatAmount(amount, showSign)}
    </Text>
  );
}
