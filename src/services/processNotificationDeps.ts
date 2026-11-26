import { ProcessNotificationDeps } from "@/utils/processNotification";
import { transactionRepository, Transaction } from "@/state/transactionRepository";
import { getMerchantMemoryMap } from "@/state/merchantMemory";
import { postPendingPaymentNotification, updateSummaryNotification } from "@/services/notificationManager";
import notifee from "@/services/notifeeSafe";
import { DeviceEventEmitter } from "react-native";
import { OWN_PACKAGE } from "@/config/appIdentity";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

export function buildSharedProcessDeps(loggerName: string = "ProcessNotification"): ProcessNotificationDeps {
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
          console.log(`[${loggerName}]`, msg);
        }
      },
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
