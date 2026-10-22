import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

type AmountDisplayProps = {
  value: string;
  onChangeText: (text: string) => void;
  currencySymbol?: string;
  style?: ViewStyle;
  autoFocus?: boolean;
};

export function AmountDisplay({
  value,
  onChangeText,
  currencySymbol = "₹",
  style,
  autoFocus = true,
}: AmountDisplayProps) {
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);
  const cursorOpacity = useSharedValue(1);

  useEffect(() => {
    cursorOpacity.value = withRepeat(
      withTiming(0, { duration: 500 }),
      -1,
      true
    );
  }, []);

  useEffect(() => {
    if (autoFocus) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoFocus]);

  const animatedCursorStyle = useAnimatedStyle(() => ({
    opacity: isFocused ? cursorOpacity.value : 0,
  }));

  const isEmpty = !value || value === "0" || value.trim() === "";
  const displayAmount = value || "0";

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={[styles.container, style]}
    >
      <TextInput
        ref={inputRef}
        style={styles.hiddenInput}
        keyboardType="decimal-pad"
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        caretHidden
      />

      <View style={styles.displayRow}>
        <Text style={styles.currencySymbol}>{currencySymbol}</Text>
        <Text style={[styles.amountText, isEmpty ? styles.emptyText : styles.activeText]}>
          {displayAmount}
        </Text>
        <Animated.View style={[styles.cursor, animatedCursorStyle]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    marginBottom: 24, // 24px space below amount display
    position: "relative",
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
  },
  displayRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  currencySymbol: {
    fontFamily: fontFamily.display,
    fontSize: 60, // Crisp Google Pay 60px amount
    fontWeight: "500",
    color: colors.textSecondary, // #5F6368
    marginRight: 4,
    includeFontPadding: false,
  },
  amountText: {
    fontFamily: fontFamily.display,
    fontSize: 60,
    fontWeight: "500",
    includeFontPadding: false,
  },
  emptyText: {
    color: colors.textDisabled, // #9AA0A6 when empty
  },
  activeText: {
    color: colors.textPrimary, // #202124 once typed
  },
  cursor: {
    width: 3,
    height: 52,
    backgroundColor: colors.primary, // #1A73E8 blinking cursor
    marginLeft: 2,
    borderRadius: 1.5,
  },
});
