import { useEffect } from "react";
import { NativeModules } from "react-native";

/**
 * AUTOMATIC DETECTION SERVICE
 * The native Android service delivers payment notifications through the
 * Headless JS task registered in App.tsx.
 */
export function useNotificationService() {
  useEffect(() => {
    const RNAndroidNotificationListener = NativeModules.RNAndroidNotificationListener;

    if (!RNAndroidNotificationListener || typeof RNAndroidNotificationListener.getPermissionStatus !== "function") {
      console.log("Notification Listener not available in this environment.");
      return;
    }

    RNAndroidNotificationListener.getPermissionStatus()
      .then((status: unknown) => console.log("Notification Access status:", status))
      .catch((error: unknown) => console.log("Notification Access status check failed:", error));
  }, []);
}
