import { NativeModules, Platform } from "react-native";
import { buildPicoWidgetPayload } from "./buildWidgetData";

export async function pushWidgetPayload(): Promise<void> {
  if (Platform.OS !== "android") return;

  try {
    const PicoWidgetModule = NativeModules.PicoWidgetModule;
    if (!PicoWidgetModule) return;

    const payload = await buildPicoWidgetPayload();
    const jsonString = JSON.stringify(payload);

    if (typeof PicoWidgetModule.setPicoPayload === "function") {
      PicoWidgetModule.setPicoPayload(jsonString);
    }

    // Keep legacy bridge functioning as before
    if (typeof PicoWidgetModule.setWidgetData === "function") {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      const todayKey = `${y}-${m}-${d}`;
      const todaySpend = payload.dailyTotals[todayKey] || 0;
      const formatted = `₹${todaySpend.toLocaleString("en-IN")}`;
      PicoWidgetModule.setWidgetData(formatted);
    }
  } catch (e) {
    // Ignore in non-native / test environment
  }
}
