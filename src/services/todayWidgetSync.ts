import { NativeModules, Platform } from "react-native";
import { AppSettings, Transaction } from "@/state/MoneyStore";

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let lastPushedPayloadString: string | null = null;

export function pushTodayWidgetUpdate(
  transactions: Transaction[],
  settings: AppSettings,
  isLocked: boolean = false
) {
  if (Platform.OS !== "android") return;
  const { PicoWidgetModule } = NativeModules;
  if (!PicoWidgetModule || typeof PicoWidgetModule.setTodayWidgetData !== "function") return;

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null;

    const now = new Date();
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const confirmedTxs = (transactions || []).filter((t) => t.status === "confirmed");
    const todaySpent = confirmedTxs
      .filter((t) => {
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

    const limit = Number(settings?.dailyLimit) || 0;
    const currencySymbol = settings?.currency || "₹";
    const formattedInteger = new Intl.NumberFormat("en-IN").format(Math.round(todaySpent));
    const amountText = `${currencySymbol}${formattedInteger}`;

    let leftText = "";
    if (limit > 0) {
      if (todaySpent <= limit) {
        const leftVal = limit - todaySpent;
        const formattedLeft = new Intl.NumberFormat("en-IN").format(Math.round(leftVal));
        leftText = `${currencySymbol}${formattedLeft} left today`;
      } else {
        const overVal = todaySpent - limit;
        const formattedOver = new Intl.NumberFormat("en-IN").format(Math.round(overVal));
        leftText = `${currencySymbol}${formattedOver} over today`;
      }
    }

    const payload = {
      dateKey,
      spent: todaySpent,
      limit,
      amountText,
      leftText,
      hideAmounts: Boolean(settings?.privacyMode),
      appLocked: Boolean(isLocked || settings?.lockEnabled)
    };

    const payloadString = JSON.stringify(payload);
    if (payloadString === lastPushedPayloadString) {
      return;
    }

    lastPushedPayloadString = payloadString;
    try {
      PicoWidgetModule.setTodayWidgetData(payloadString);
    } catch (e) {
      console.warn("Failed to update Today widget:", e);
    }
  }, 1000);
}

export function clearTodayWidgetData() {
  if (Platform.OS !== "android") return;
  const { PicoWidgetModule } = NativeModules;
  if (!PicoWidgetModule || typeof PicoWidgetModule.setTodayWidgetData !== "function") return;

  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  const payload = {
    dateKey: "",
    spent: 0,
    limit: 0,
    amountText: "₹0",
    leftText: "",
    hideAmounts: false,
    appLocked: false
  };

  const payloadString = JSON.stringify(payload);
  lastPushedPayloadString = payloadString;
  try {
    PicoWidgetModule.setTodayWidgetData(payloadString);
  } catch (e) {
    console.warn("Failed to clear Today widget data:", e);
  }
}
