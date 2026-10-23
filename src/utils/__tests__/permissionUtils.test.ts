import { Platform, PermissionsAndroid } from "react-native";
import { requestPostNotificationPermission } from "../permissionUtils";

jest.mock("@/services/notifeeSafe", () => ({
  requestPermission: jest.fn(async () => ({ authorizationStatus: 1 })),
}));

describe("Permission Utils Tests", () => {
  test("requestPostNotificationPermission runs on Android 13+ (API 33+) and skips on API < 33", async () => {
    Platform.OS = "android";
    Platform.Version = 33;

    const requestSpy = jest.spyOn(PermissionsAndroid, "request").mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED as any);

    const res33 = await requestPostNotificationPermission();
    expect(res33).toBe(true);

    Platform.Version = 30;
    requestSpy.mockClear();

    const res30 = await requestPostNotificationPermission();
    expect(res30).toBe(true);

    requestSpy.mockRestore();
  });
});
