import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";

let isRequesting = false;

export async function requestPostNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  if (isRequesting) return false;

  try {
    isRequesting = true;

    // Check current permission state before invoking any native request API
    // so resume handlers or AppState changes cannot create an endless request loop.
    if (Platform.Version >= 33) {
      const current = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (current) return true;

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  } catch (e) {
    if (__DEV__) console.warn("[Permissions] Error requesting POST_NOTIFICATIONS:", e);
    return false;
  } finally {
    isRequesting = false;
  }
}
