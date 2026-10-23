import { OWN_PACKAGE, APP_SCHEME } from "../appIdentity";
import appConfig from "../../../app.json";

describe("Phase 0: App Identity Configuration", () => {
  test("OWN_PACKAGE equals android.package in app.json (com.pico.app)", () => {
    expect(OWN_PACKAGE).toBe("com.pico.app");
    expect(OWN_PACKAGE).toBe(appConfig.expo.android.package);
  });

  test("APP_SCHEME equals scheme in app.json (pico)", () => {
    expect(APP_SCHEME).toBe("pico");
    expect(APP_SCHEME).toBe(appConfig.expo.scheme);
  });
});
