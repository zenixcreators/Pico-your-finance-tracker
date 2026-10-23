import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";
import notifee from "@/services/notifeeSafe";

export async function requestPostNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;

  try {
    // Attempt Notifee permission request first
    if (typeof notifee.requestPermission === "function") {
      const settings = await notifee.requestPermission();
      // 1 = AUTHORIZED, 2 = DENIED
      if (settings && typeof settings.authorizationStatus === "number") {
        if (settings.authorizationStatus >= 1) return true;
      }
    }

    if (Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        if (__DEV__) console.warn("[Permissions] POST_NOTIFICATIONS permission denied");
        Alert.alert(
          "Notifications Disabled",
          "Pico requires notification permission to notify you about captured payments. Tap Settings to enable notifications.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Settings", onPress: () => Linking.openSettings() }
          ]
        );
        return false;
      }
    }
    return true;
  } catch (e) {
    if (__DEV__) console.warn("[Permissions] Error requesting POST_NOTIFICATIONS:", e);
    return false;
  }
}
