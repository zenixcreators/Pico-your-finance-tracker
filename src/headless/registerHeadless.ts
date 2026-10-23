import { AppRegistry, DeviceEventEmitter, Platform } from "react-native";
import { RNAndroidNotificationListenerHeadlessJsName } from "react-native-android-notification-listener";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { OWN_PACKAGE } from "@/config/appIdentity";
import { processNotification, ProcessNotificationDeps } from "@/utils/processNotification";
import { transactionRepository, Transaction } from "@/state/transactionRepository";
import { getMerchantMemoryMap } from "@/state/merchantMemory";
import { postPendingPaymentNotification, updateSummaryNotification } from "@/services/notificationManager";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import notifee from "@/services/notifeeSafe";

const NOTIFICATION_DEBUG_KEY = "pico:notificationDebug:v1";

export function redactLogMessage(str: string): string {
  if (!str) return "";
  return str
    .replace(/(?:₹|rs\.?|inr|\$)\s*[\d,]+(?:\.\d{1,2})?/gi, "[AMOUNT]")
    .replace(/\b(to|at|from|for|by)\s+([A-Za-z0-9&.\- ]+?)(?=\s+(?:on|using|via|ref|upi|bal|account|a\/c|ending)|[.,;]|$)/gi, "$1 [NAME/MERCHANT]")
    .replace(/\b(?:account|a\/c|card|ending|xx|x)\s*[:#-]?\s*(?:\w*x*\d+)\b/gi, "[ACCOUNT]")
    .replace(/\b\d{4,}\b/g, "[DIGITS]");
}

export async function appendNotificationDebug(message: string) {
  try {
    const redacted = __DEV__ ? message : redactLogMessage(message);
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
  } catch {
    return 0;
  }
}

export function buildProcessDeps(): ProcessNotificationDeps {
  return {
    repository: transactionRepository,
    clock: {
      now: () => Date.now(),
      isoNow: () => new Date().toISOString(),
    },
    merchantMemory: {
      getMap: getMerchantMemoryMap,
    },
    notifier: {
      postPendingNotification: postPendingPaymentNotification,
      cancelNotification: async (id: string) => {
        await notifee.cancelNotification(`pending_${id}`);
        await updateSummaryNotification();
      },
    },
    logger: {
      log: (msg: string) => {
        appendNotificationDebug(msg);
        if (__DEV__) {
          console.log("[ProcessNotification]", msg);
        }
      },
    },
    widgets: {
      updateTelemetry: updateWidgetTelemetry,
    },
    events: {
      emitTransactionAdded: (tx: Transaction) => {
        DeviceEventEmitter.emit("pico:transactionAdded", tx);
      },
    },
    ownPackageName: OWN_PACKAGE,
    isDebug: __DEV__,
  };
}

export const headlessNotificationHandler = async (event: any): Promise<Transaction | null> => {
  const deps = buildProcessDeps();
  return processNotification(deps, event);
};

export function registerHeadlessHandler() {
  if (Platform.OS === "android") {
    try {
      AppRegistry.registerHeadlessTask(
        RNAndroidNotificationListenerHeadlessJsName,
        () => async (event: any) => {
          await headlessNotificationHandler(event);
        }
      );
    } catch (e) {
      console.error("Headless Task registration failed:", e);
    }
  }
}

// Auto-register on module import
registerHeadlessHandler();
