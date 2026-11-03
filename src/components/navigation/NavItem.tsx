import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { layout } from "@/theme/spacing";

type NavItemProps = {
  isFocused: boolean;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

export function NavItem({ isFocused, iconName, onPress }: NavItemProps) {
  const iconGlyph = isFocused ? iconName : (`${iconName}-outline` as keyof typeof Ionicons.glyphMap);
  const iconColor = isFocused ? colors.navActiveContent : colors.navInactiveIcon;

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.rippleWhite, borderless: true, radius: 28 }}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [
        styles.tabItem,
        pressed && styles.tabItemPressed,
      ]}
    >
      <View style={styles.iconWrap} pointerEvents="none">
        <Ionicons name={iconGlyph} size={22} color={iconColor} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    flex: 1,
    height: "100%",
    minHeight: layout.touchTargetMin,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  tabItemPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.93 }],
  },
  iconWrap: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
});
