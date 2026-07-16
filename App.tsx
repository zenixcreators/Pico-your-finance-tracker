import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppLockGate } from "@/components/AppLockGate";
import { BottomTabNavigator } from "@/navigation/BottomTabNavigator";
import { MoneyStoreProvider } from "@/state/MoneyStore";
import { useNotificationService } from "@/hooks/useNotificationService";
import { colors } from "@/theme/colors";

function AppContent() {
  useNotificationService();
  return (
    <AppLockGate>
      <NavigationContainer>
        <StatusBar backgroundColor={colors.transparent} style="light" translucent />
        <BottomTabNavigator />
      </NavigationContainer>
    </AppLockGate>
  );
}

export default function App() {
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
