import { AppRegistry, Platform } from "react-native";
import { RNAndroidNotificationListenerHeadlessJsName } from "react-native-android-notification-listener";
import { processNotification } from "@/utils/processNotification";
import { Transaction } from "@/state/transactionRepository";
import { buildSharedProcessDeps, redactLogMessage, appendNotificationDebug } from "@/services/processNotificationDeps";

export { redactLogMessage, appendNotificationDebug };
export const buildProcessDeps = buildSharedProcessDeps;

export const headlessNotificationHandler = async (event: any): Promise<Transaction | null> => {
  const deps = buildSharedProcessDeps("HeadlessProcess");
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
