import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Platform, StyleSheet, View } from "react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "@/headless/registerHeadless";
import { AppLockGate } from "@/components/AppLockGate";
import { BottomTabNavigator } from "@/navigation/BottomTabNavigator";
import { OnboardingModal } from "@/components/modals/OnboardingModal";
import { MoneyStoreProvider } from "@/state/MoneyStore";
import { useNotificationService } from "@/hooks/useNotificationService";
import { colors } from "@/theme/colors";
import { requestPostNotificationPermission } from "@/utils/permissionUtils";
import { reconcilePendingNotifications } from "@/services/notificationManager";
import { useMoneyStore } from "@/state/MoneyStore";
import { WelcomeScreen } from "@/welcome/WelcomeScreen";
import { skipWelcome, startWelcome } from "@/welcome/welcomeState";

void SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { loading, settings } = useMoneyStore();
  const [welcomeFinished, setWelcomeFinished] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  useNotificationService();

  const finishWelcome = useCallback(() => setWelcomeFinished(true), []);
  const hideSplash = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        SplashScreen.hideAsync().catch(() => undefined);
      });
    });
  }, []);

  useEffect(() => {
    if (loading) return;
    if (settings.hasOnboarded) {
      if (startWelcome(true)) {
        setShowWelcome(true);
      } else {
        setWelcomeFinished(true);
      }
    } else {
      skipWelcome();
      hideSplash();
    }
  }, [hideSplash, loading, settings.hasOnboarded]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    requestPostNotificationPermission().catch(() => undefined);
    reconcilePendingNotifications().catch(() => undefined);

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        reconcilePendingNotifications().catch(() => undefined);
      }
    });

    const hourlyTimer = setInterval(() => {
    }, 1000 * 60 * 60);

    return () => {
      subscription.remove();
      clearInterval(hourlyTimer);
    };
  }, []);

  if (loading || (settings.hasOnboarded && !showWelcome && !welcomeFinished)) return null;
  if (!settings.hasOnboarded) return <OnboardingModal />;

  return (
    <>
      {showWelcome && !welcomeFinished ? (
        <WelcomeScreen
          userName={settings.userName}
          onReady={hideSplash}
          onFinished={finishWelcome}
        />
      ) : (
        <AppLockGate>
          <NavigationContainer>
            <StatusBar style="dark" translucent={true} backgroundColor="transparent" />
            <BottomTabNavigator />
            <OnboardingModal />
          </NavigationContainer>
        </AppLockGate>
      )}
    </>
  );
}

export default function App() {
  try {
    const [fontsLoaded] = useFonts({
      "clash-display": require("./assets/fonts/ClashDisplay-Semibold.ttf"),
      "plus-jakarta-sans": require("./assets/fonts/PlusJakartaSans-Regular.ttf"),
      "plus-jakarta-sans-semibold": require("./assets/fonts/PlusJakartaSans-SemiBold.ttf"),
      "jetbrains-mono": require("./assets/fonts/JetBrainsMono-Regular.ttf"),
      "jetbrains-mono-bold": require("./assets/fonts/JetBrainsMono-Bold.ttf"),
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
    flex: 1,
  },
  loading: {
    alignItems: "center",
    backgroundColor: colors.bgBase,
    flex: 1,
    justifyContent: "center",
  },
});
