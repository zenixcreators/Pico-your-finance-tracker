import { useEffect } from "react";
import { ActivityIndicator, AppState, Platform, StyleSheet, View } from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "@/headless/registerHeadless";
export { updateWidgetTelemetry } from "@/headless/registerHeadless";
import { AppLockGate } from "@/components/AppLockGate";
import { BottomTabNavigator } from "@/navigation/BottomTabNavigator";
import { OnboardingModal } from "@/components/modals/OnboardingModal";
import { MoneyStoreProvider } from "@/state/MoneyStore";
import { useNotificationService } from "@/hooks/useNotificationService";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import { colors } from "@/theme/colors";
import { requestPostNotificationPermission } from "@/utils/permissionUtils";

function AppContent() {
  useNotificationService();

  useEffect(() => {
    if (Platform.OS !== "android") return;
    pushWidgetPayload().catch(() => undefined);
    requestPostNotificationPermission().catch(() => undefined);

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        pushWidgetPayload().catch(() => undefined);
        requestPostNotificationPermission().catch(() => undefined);
      }
    });

    const hourlyTimer = setInterval(() => {
      pushWidgetPayload().catch(() => undefined);
    }, 1000 * 60 * 60);

    return () => {
      subscription.remove();
      clearInterval(hourlyTimer);
    };
  }, []);

  return (
    <AppLockGate>
      <NavigationContainer>
        <StatusBar backgroundColor={colors.transparent} style="dark" translucent />
        <BottomTabNavigator />
        <OnboardingModal />
      </NavigationContainer>
    </AppLockGate>
  );
}

export default function App() {
  try {
    const [fontsLoaded] = useFonts({
      "clash-display": require("./assets/fonts/ClashDisplay-Semibold.ttf"),
      "plus-jakarta-sans": require("./assets/fonts/PlusJakartaSans-Regular.ttf"),
      "plus-jakarta-sans-semibold": require("./assets/fonts/PlusJakartaSans-SemiBold.ttf"),
      "jetbrains-mono": require("./assets/fonts/JetBrainsMono-Regular.ttf"),
      "jetbrains-mono-bold": require("./assets/fonts/JetBrainsMono-Bold.ttf")
    });

    if (!fontsLoaded) {
      return (
        <GestureHandlerRootView style={styles.root}>
          <View style={styles.loading}>
            <ActivityIndicator color={colors.textPrimary} />
          </View>
        </GestureHandlerRootView>
      );
    }

    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <MoneyStoreProvider>
            <AppContent />
          </MoneyStoreProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  } catch (e) {
    console.error("Pico Render Error:", e);
    return null;
  }
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  loading: {
    alignItems: "center",
    backgroundColor: colors.bgBase,
    flex: 1,
    justifyContent: "center"
  }
});
