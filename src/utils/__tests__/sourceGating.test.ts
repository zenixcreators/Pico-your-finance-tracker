import { isPackageAllowed, isOwnAppPackage } from "../sourceGating";

describe("Phase 1: Source Gating & App Allowlist/Denylist", () => {
  test("allows supported bank & UPI packages", () => {
    expect(isPackageAllowed("com.phonepe.app")).toBe(true);
    expect(isPackageAllowed("com.google.android.apps.nfc.phone")).toBe(true); // GPay
    expect(isPackageAllowed("com.hdfcbank.payzapp")).toBe(true);
    expect(isPackageAllowed("com.sbi.upi")).toBe(true);
    expect(isPackageAllowed("net.one97.paytm")).toBe(true);
  });

  test("denies chat, social, and messaging packages", () => {
    expect(isPackageAllowed("com.whatsapp")).toBe(false);
    expect(isPackageAllowed("org.telegram.messenger")).toBe(false);
    expect(isPackageAllowed("com.instagram.android")).toBe(false);
    expect(isPackageAllowed("com.facebook.katana")).toBe(false);
  });

  test("ignores MoneyOS's own package (com.pico.app) to prevent self-capture loops", () => {
    expect(isOwnAppPackage("com.pico.app", "com.pico.app")).toBe(true);
    expect(isOwnAppPackage("com.phonepe.app", "com.pico.app")).toBe(false);
    expect(isOwnAppPackage("com.example.picobank", "com.pico.app")).toBe(false); // Does NOT ignore substring
  });

  test("allows com.android.shell ONLY in debug/__DEV__ build", () => {
    const isDebug = true;
    const isRelease = false;

    expect(isPackageAllowed("com.android.shell", isDebug)).toBe(true);
    expect(isPackageAllowed("com.android.shell", isRelease)).toBe(false);
  });
});
