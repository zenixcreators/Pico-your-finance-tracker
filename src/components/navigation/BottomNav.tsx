import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { NavItem } from "@/components/navigation/NavItem";
import { colors } from "@/theme/colors";
import { layout, spacing } from "@/theme/spacing";

type TabRouteName = "Home" | "Analysis" | "Explore" | "Profile";

const TAB_META: Record<TabRouteName, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  Home: { label: "Home", icon: "home" },
  Analysis: { label: "Insights", icon: "pie-chart" },
  Explore: { label: "Explore", icon: "grid" },
  Profile: { label: "Profile", icon: "person" }
};

export function BottomNav({ state, navigation, descriptors }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 4) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const routeName = route.name as TabRouteName;
          const tab = TAB_META[routeName];

          if (!tab) return null;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <NavItem
              key={route.key}
              isFocused={isFocused}
              label={tab.label}
              iconName={tab.icon}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.navBackground, // #F3F6FC slightly tinted surface
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,   // 1px #DADCE0 top border
    elevation: 0,
  },
  bar: {
    flexDirection: 'row',
    height: layout.navHeight, // ~62px compact height
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.xxs,
  },
});
