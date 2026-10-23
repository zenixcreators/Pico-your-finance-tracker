const DENIED_PACKAGES = new Set([
  "com.whatsapp",
  "com.whatsapp.w4b",
  "org.telegram.messenger",
  "com.instagram.android",
  "com.facebook.katana",
  "com.facebook.orca",
  "com.snapchat.android",
  "com.slack",
  "com.discord",
  "com.twitter.android",
]);

export function isPackageAllowed(packageName: string, isDebug: boolean = false): boolean {
  if (!packageName) return false;
  const norm = packageName.trim().toLowerCase();

  // Explicitly deny chat and social media apps
  if (DENIED_PACKAGES.has(norm)) {
    return false;
  }

  // Shell test notifications in debug build
  if (norm === "com.android.shell" && isDebug) {
    return true;
  }

  // Allow any SMS app, bank app, or payment/wallet app
  if (
    norm.includes("messaging") ||
    norm.includes("mms") ||
    norm.includes("sms") ||
    norm.includes("bank") ||
    norm.includes("upi") ||
    norm.includes("pay") ||
    norm.includes("paisa") ||
    norm.includes("wallet") ||
    norm.includes("cred") ||
    norm.includes("money") ||
    norm.includes("slice") ||
    norm.includes("truecaller") ||
    norm.includes("one97") ||
    norm.includes("phonepe") ||
    norm.includes("nfc.phone") ||
    norm.includes("dreamplug")
  ) {
    return true;
  }

  return false;
}

export function isOwnAppPackage(packageName: string, ownPackageName: string = "com.pico.app"): boolean {
  if (!packageName) return false;
  const norm = packageName.trim().toLowerCase();
  const ownNorm = ownPackageName.trim().toLowerCase();
  return norm === ownNorm;
}
