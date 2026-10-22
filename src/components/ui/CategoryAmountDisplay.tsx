import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type CategoryAmountDisplayProps = {
  amount: number;
  currencySymbol?: string;
};

export function CategoryAmountDisplay({
  amount,
  currencySymbol = "₹",
}: CategoryAmountDisplayProps) {
  const isZero = amount === 0;
  const formattedStr = Math.abs(amount).toFixed(2);
  const [integer, decimal] = formattedStr.split(".");
  const formattedInteger = new Intl.NumberFormat("en-IN").format(parseInt(integer, 10) || 0);

  return (
    <View style={styles.container}>
      {/* Main digits: Figtree Medium 16px (#9AA0A6 if 0, #202124 if >0) */}
      <Text
        style={[
          styles.mainDigits,
          { color: isZero ? colors.textDisabled : colors.textPrimary }
        ]}
      >
        {currencySymbol}{formattedInteger}
      </Text>
      {/* Decimals (".00"): 13px #9AA0A6 */}
      <Text style={styles.decimalDigits}>
        .{decimal}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "flex-end",
  },
  mainDigits: {
    fontFamily: fontFamily.display, // Figtree Medium
    fontSize: 16,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  decimalDigits: {
    fontFamily: fontFamily.display, // Figtree
    fontSize: 13,
    fontWeight: "400",
    color: colors.textDisabled, // #9AA0A6
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
