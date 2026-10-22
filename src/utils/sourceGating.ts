const ALLOWED_PACKAGES = new Set([
  "com.phonepe.app",
  "com.google.android.apps.nfc.phone", // GPay
  "net.one97.paytm",
  "com.sbi.upi",
  "com.hdfcbank.payzapp",
  "com.icicibank.mobilebanking",
  "com.axis.mobile",
  "com.dreamplug.credapp",
  "com.kotak.mbanking",
  "com.indusind.mobile",
]);

const DENIED_PACKAGES = new Set([
  "com.whatsapp",
  "com.whatsapp.w4b",
  "org.telegram.messenger",
  "com.instagram.android",
  "com.facebook.katana",
  "com.facebook.orca",
  "com.google.android.apps.messaging",
]);

export function isPackageAllowed(packageName: string, isDebug: boolean = false): boolean {
  if (!packageName) return false;
  const norm = packageName.trim().toLowerCase();

  if (DENIED_PACKAGES.has(norm)) {
    return false;
  }

  if (ALLOWED_PACKAGES.has(norm)) {
    return true;
  }

  // Shell test notifications in debug build
  if (norm === "com.android.shell" && isDebug) {
    return true;
  }

  // General heuristic for banking & payment packages
  if (
    norm.includes("bank") ||
    norm.includes("upi") ||
    norm.includes("pay") ||
    norm.includes("wallet")
  ) {
    return true;
  }

  return false;
}

export function isOwnAppPackage(packageName: string, ownPackageName: string = "com.moneyos.pico"): boolean {
  if (!packageName) return false;
  const norm = packageName.trim().toLowerCase();
  const ownNorm = ownPackageName.trim().toLowerCase();
  return norm === ownNorm || norm.includes("moneyos") || norm.includes("pico");
}
