import { useEffect } from "react";
import { ActivityIndicator, AppRegistry, AppState, DeviceEventEmitter, NativeModules, Platform, StyleSheet, View } from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RNAndroidNotificationListenerHeadlessJsName } from "react-native-android-notification-listener";

import { AppLockGate } from "@/components/AppLockGate";
import { BottomTabNavigator } from "@/navigation/BottomTabNavigator";
import { OnboardingModal } from "@/components/modals/OnboardingModal";
import { MoneyStoreProvider } from "@/state/MoneyStore";
import { transactionRepository, Transaction as RepoTransaction } from "@/state/transactionRepository";
import { useNotificationService } from "@/hooks/useNotificationService";
import { parseNotification, parseRefund, isSupportedNotificationApp, shouldAutoCaptureSource } from "@/utils/notificationParser";
import { checkDuplicateStatus, computeRawHash } from "@/utils/deduplication";
import { getMerchantMemoryMap, resolveCategoryForMerchant } from "@/state/merchantMemory";
import { applyRefundToMatchingTransaction } from "@/utils/refunds";
import { getNotificationSearchText, normalizeNotificationPayload } from "@/utils/notificationPayload";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import { colors } from "@/theme/colors";

const STORAGE_KEY = "pico:v1";
const NOTIFICATION_DEBUG_KEY = "pico:notificationDebug:v1";
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

function redactLogMessage(str: string): string {
  if (!str) return "";
  return str
    .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/gi, "[AMOUNT]")
    .replace(/\b\d{5,}\b/g, "[REDACTED]");
}

async function appendNotificationDebug(message: string) {
  try {
    const redacted = redactLogMessage(message);
    const raw = await AsyncStorage.getItem(NOTIFICATION_DEBUG_KEY);
    const logs = raw ? (JSON.parse(raw) as string[]) : [];
    const nextLogs = [`${new Date().toLocaleString("en-IN")}: ${redacted}`, ...logs].slice(0, 40);
    await AsyncStorage.setItem(NOTIFICATION_DEBUG_KEY, JSON.stringify(nextLogs));
  } catch {
    // Debug logging must never block notification capture.
  }
}

export async function updateWidgetTelemetry(): Promise<number> {
  try {
    const txs = await transactionRepository.getAll();
    const now = new Date();
    const todaySpent = txs
      .filter((t) => {
        if (t.status !== "confirmed") return false;
        const d = new Date(t.timestamp);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      })
      .reduce(
        (sum, t) => sum + Math.max(0, (Number(t.amount) || 0) - (Number(t.refundedAmount) || 0)),
        0
      );

    if (Platform.OS === "android") {
      await pushWidgetPayload();
    }
    return todaySpent;
  } catch (e) {
    return 0;
  }
}

/**
 * Handle background notifications when app is killed or in background
 */
const headlessNotificationHandler = async (event: any) => {
  const notification = normalizeNotificationPayload(event);
  if (!notification) {
    await appendNotificationDebug("Received empty notification payload");
    return;
  }

  const appName = notification.app || "Auto-Detected";

  if (notification.app) {
    const app = notification.app.toLowerCase().trim();

    if (!isSupportedNotificationApp(app)) {
      if (!app.includes("android") && !app.includes("service")) {
          await appendNotificationDebug(`Ignored app: ${notification.app}`);
      }
      return;
    }

    if (!shouldAutoCaptureSource(app)) {
      await appendNotificationDebug(`Ignored non-bank payment source: ${notification.app}`);
      return;
    }
  }

  const searchText = getNotificationSearchText(notification);
  await appendNotificationDebug(`Notification from ${appName}: ${searchText.slice(0, 180) || "no readable text"}`);

  try {
    await transactionRepository.ensureMigrated();
    const existingTxs = await transactionRepository.getAll();

    // 1. Check for Refund / Reversal
    const refund = parseRefund(searchText, appName);
    if (refund) {
      const updatedTx = applyRefundToMatchingTransaction(existingTxs, refund);
      if (updatedTx) {
        await transactionRepository.upsert(updatedTx);
        await updateWidgetTelemetry();
        await appendNotificationDebug(`Matched refund: ₹${refund.amount} for ${updatedTx.merchant}`);
        DeviceEventEmitter.emit("pico:transactionAdded", updatedTx);
      } else {
        await appendNotificationDebug(`Unmatched refund ignored: ₹${refund.amount} ${refund.merchant}`);
      }
      return;
    }

    // 2. Parse Outgoing Expense Notification
    const parsed = parseNotification(searchText, appName);
    if (!parsed) {
      await appendNotificationDebug(`Could not parse payment text`);
      return;
    }

    const rawHash = computeRawHash(searchText);
    const candidateWithHash = { ...parsed, rawHash };

    // 3. Deduplication Check
    const now = Date.now();
    const dupResult = checkDuplicateStatus(existingTxs, candidateWithHash, now, DUPLICATE_WINDOW_MS);

    if (dupResult.isDuplicate) {
      await appendNotificationDebug(`Skipped duplicate: ₹${parsed.amount} ${parsed.merchant}`);
      return;
    }

    // 4. Category & Memory Lookup
    const rawState = await AsyncStorage.getItem(STORAGE_KEY);
    const state = rawState ? JSON.parse(rawState) : {};
    const categories = Array.isArray(state.categories) ? state.categories : [];
    const memoryMap = await getMerchantMemoryMap();
    const categoryId = resolveCategoryForMerchant(parsed.merchant, categories, memoryMap);

    const memEntry = memoryMap[parsed.merchant.toLowerCase().trim()];
    const isTrustedMerchant = (state.settings?.autoAddTrustedMerchants && memEntry && memEntry.count >= 2);

    // 5. Routing Logic: Store automatically as confirmed unless it's a possible duplicate
    let status: "confirmed" | "needs_review" = "confirmed";
    let reviewReason: string | undefined = undefined;

    if (dupResult.isPossibleDuplicate) {
      status = "needs_review";
      reviewReason = "Possible duplicate payment";
    }

    const finalMerchant = dupResult.mergedMerchant || parsed.merchant;

    const newTx: RepoTransaction = {
      id: `tx-${now}-${Math.random().toString(36).slice(2, 8)}`,
      amount: parsed.amount,
      merchant: finalMerchant,
      reason: "Auto-detected (Background)",
      categoryId,
      paymentApp: parsed.paymentApp,
      timestamp: new Date().toISOString(),
      status,
      confidence: parsed.confidence,
      reviewReason,
      possibleDuplicateOf: dupResult.existingId,
      rawHash,
      parsedSource: appName,
      updatedAt: new Date().toISOString(),
    };

    await transactionRepository.upsert(newTx);
    await updateWidgetTelemetry();
    await appendNotificationDebug(`Saved [${status}]: ₹${parsed.amount} ${finalMerchant} (${parsed.sourceType})`);
    DeviceEventEmitter.emit("pico:transactionAdded", newTx);
  } catch (e) {
    await appendNotificationDebug(`Processing failed: ${String(e)}`);
    console.error("Background Error:", e);
  }
};

if (Platform.OS === "android") {
  try {
    AppRegistry.registerHeadlessTask(
      RNAndroidNotificationListenerHeadlessJsName,
      () => headlessNotificationHandler
    );
  } catch (e) {
    console.error("Headless Task registration failed:", e);
  }
}

function AppContent() {
  useNotificationService();

  useEffect(() => {
    if (Platform.OS !== "android") return;
    pushWidgetPayload().catch(() => undefined);

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        pushWidgetPayload().catch(() => undefined);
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
