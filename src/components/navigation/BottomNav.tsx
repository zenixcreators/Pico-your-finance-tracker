import { useEffect, useRef, useState } from "react";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Animated as RNAnimated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { NavItem } from "@/components/navigation/NavItem";
import { FloatingAddButton } from "@/components/navigation/FloatingAddButton";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type TabRouteName = "Home" | "Analysis" | "Explore" | "Profile";

const TAB_META: Record<TabRouteName, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  Home: { label: "Home", icon: "home" },
  Analysis: { label: "Insights", icon: "pie-chart" },
  Explore: { label: "Categories", icon: "grid" },
  Profile: { label: "Settings", icon: "person" },
};

type BottomNavProps = BottomTabBarProps & {
  onAdd: () => void;
  addVisible?: boolean;
};

export function BottomNav({ state, navigation, onAdd, addVisible = true }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const routeTabs = state.routes
    .map((route) => ({ route, tab: TAB_META[route.name as TabRouteName] }))
    .filter((entry) => Boolean(entry.tab));

  // Immediate local active index state for zero-delay visual response
  const [activeIndex, setActiveIndex] = useState(state.index);

  const baseIndicatorWidth = 38;
  const sidePadding = spacing.xs; // 8px
  const contentWidth = Math.min(220, Math.max(200, screenWidth - 88));
  const fabGap = 10;
  const fabWidth = 56;
  const groupWidth = contentWidth + fabGap + fabWidth;
  const groupMargin = Math.max(8, (screenWidth - groupWidth) / 2);
  const fabRightOffset = groupMargin;
  const barWidth = contentWidth;
  const innerWidth = Math.max(0, barWidth - sidePadding * 2);
  const slotWidth = routeTabs.length > 0 ? innerWidth / routeTabs.length : 0;

  // Function to calculate exact target X position for any tab index
  const getTargetX = (index: number) => {
    if (slotWidth <= 0) return sidePadding;
    return sidePadding + index * slotWidth + (slotWidth - baseIndicatorWidth) / 2;
  };

  const activeX = useRef(new RNAnimated.Value(getTargetX(activeIndex))).current;

  // Sync with React Navigation state changes (e.g. initial mount or external navigation)
  useEffect(() => {
    setActiveIndex(state.index);
  }, [state.index]);

  // Sync indicator position whenever active tab index or slot width changes
  useEffect(() => {
    const targetX = getTargetX(activeIndex);
    RNAnimated.timing(activeX, {
      toValue: targetX,
      duration: 110,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [activeIndex, slotWidth]);

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        <View style={[styles.navContent, { width: contentWidth }]}>
          <RNAnimated.View
            pointerEvents="none"
            style={[styles.activeIndicator, { left: activeX, width: baseIndicatorWidth }]}
          />
          {state.routes.map((route, index) => {
            const isFocused = activeIndex === index;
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
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

                // 1. Instant zero-delay local state update & spring animation trigger
                const targetXForRoute = getTargetX(index);
                setActiveIndex(index);
                RNAnimated.timing(activeX, {
                  toValue: targetXForRoute,
                  duration: 110,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: false,
                }).start();

                // 2. Perform navigation
                navigation.navigate(route.name);
              }
            };

            return (
              <View key={route.key} style={{ width: slotWidth }}>
                <NavItem
                  isFocused={isFocused}
                  label={tab.label}
                  iconName={tab.icon}
                  onPress={onPress}
                />
              </View>
            );
          })}
        </View>
        <FloatingAddButton
          onPress={onAdd}
          visible={addVisible}
          placement="nav-side"
          rightOffset={fabRightOffset}
        />
      </View>
      <View style={[styles.safeAreaFill, { height: insets.bottom }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.transparent,
    elevation: 0,
  },
  bar: {
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginBottom: 0,
    backgroundColor: colors.transparent,
  },
  navContent: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.xs,
    position: "relative",
    marginRight: 66,
    borderRadius: 18,
    backgroundColor: colors.navBackground,
  },
  safeAreaFill: {
    width: "100%",
    backgroundColor: colors.navBackground,
  },
  activeIndicator: {
    position: "absolute",
    zIndex: 1,
    elevation: 1,
    left: 0,
    top: 9,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.navActiveSurface,
  },
});
