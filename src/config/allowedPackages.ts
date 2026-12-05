/**
 * Payment & Banking Package Allowlist
 * Every package entry is marked with TODO(verify) - verify with `adb shell pm list packages`.
 */
export type PackageEntry = {
  packageName: string;
  label: string;
  notes?: string;
};

export const ALLOWED_PACKAGES_CONFIG: PackageEntry[] = [
  // Payment & Wallet Apps
  { packageName: "com.phonepe.app", label: "PhonePe" },
  { packageName: "com.google.android.apps.nbu.paisa.user", label: "Google Pay" },
  { packageName: "com.google.android.apps.nfc.phone", label: "Google Pay NFC (Unverified)" },
  { packageName: "net.one97.paytm", label: "Paytm" },
  { packageName: "com.cred.club", label: "CRED" },
  { packageName: "com.dreamplug.credapp", label: "CRED App" },
  { packageName: "in.org.npci.upiapp", label: "BHIM UPI" },
  { packageName: "in.amazon.mShop.android.shopping", label: "Amazon Pay IN" },
  { packageName: "com.amazon.mShop.android.shopping", label: "Amazon Pay Global" },
  { packageName: "com.naviapp", label: "Navi" },
  { packageName: "com.mobikwik_new", label: "MobiKwik" },
  { packageName: "com.freecharge.android", label: "Freecharge" },
  { packageName: "com.fampay.in", label: "FamApp" },
  { packageName: "com.tatadigital.tcp", label: "Tata Neu" },
  { packageName: "com.samsung.android.spay", label: "Samsung Pay" },
  { packageName: "com.myairtelapp", label: "Airtel Thanks" },
  { packageName: "com.hdfcbank.payzapp", label: "PayZapp (HDFC)" },

  // Bank Apps
  { packageName: "com.sbi.upi", label: "BHIM SBI Pay" },
  { packageName: "com.sbi.oa", label: "SBI Yono" },
  { packageName: "com.sbi.lotusintouch", label: "SBI Card" },
  { packageName: "com.snapwork.hdfc", label: "HDFC MobileBanking" },
  { packageName: "com.hdfcbank.android", label: "HDFC Bank" },
  { packageName: "com.csam.icici.mobile.otpro.android", label: "iMobile Pay (ICICI)" },
  { packageName: "com.icicibank.mobile", label: "ICICI Bank" },
  { packageName: "com.icicibank.mobilebanking", label: "iMobile (ICICI)" },
  { packageName: "com.msf.kbank.mobile", label: "Kotak 811" },
  { packageName: "com.kotak.mbanking", label: "Kotak Mobile" },
  { packageName: "com.axis.mobile", label: "Axis Mobile" },
  { packageName: "com.axis.open", label: "Axis Open" },
  { packageName: "com.indicent.mobile", label: "IndusInd" },
  { packageName: "com.indusind.mobile", label: "IndusMobile" },
  { packageName: "com.idfcfirstbank.mobile", label: "IDFC FIRST Bank" },
  { packageName: "com.yesbank.mobile", label: "YES Bank" },
  { packageName: "com.canarabank.mobile", label: "Canara Bank" },
  { packageName: "com.canarabank.ai1", label: "Canara ai1" },
  { packageName: "com.bob.mobile", label: "BOB World" },
  { packageName: "com.bankofbaroda.mconnect", label: "BOB mConnect" },
  { packageName: "com.pnb.mbank", label: "PNB ONE" },
  { packageName: "com.pnb.one", label: "PNB One" },
  { packageName: "com.infrasofttech.uboi", label: "Union Bank Vyom" },
  { packageName: "com.fedmobile", label: "FedMobile (Federal Bank)" },
  { packageName: "com.rblbank.mobank", label: "RBL MoBank" },
  { packageName: "com.sc.scmobile.in", label: "SC Mobile (Standard Chartered)" },
  { packageName: "com.citibank.mobile.in", label: "Citi Mobile IN" },
  { packageName: "corp.jupiter.money", label: "Jupiter Money" },
  { packageName: "money.fi.app", label: "Fi Money" },
  { packageName: "org.slicepay", label: "Slice" },

  // SMS Apps
  { packageName: "com.google.android.apps.messaging", label: "Google Messages" },
  { packageName: "com.samsung.android.messaging", label: "Samsung Messages" },
  { packageName: "com.android.mms", label: "Android Messaging" },
  { packageName: "com.truecaller", label: "Truecaller" },
  { packageName: "com.miui.smsextra", label: "Xiaomi Messaging" },
  { packageName: "com.miui.mms", label: "Xiaomi MMS" },
  { packageName: "com.oneplus.mms", label: "OnePlus Messages" },
  { packageName: "com.heytap.mms", label: "OPPO Messages" },
  { packageName: "com.coloros.mms", label: "ColorOS Messages" },
  { packageName: "com.vivo.mms", label: "Vivo Messages" },
  { packageName: "com.motorola.messaging", label: "Motorola Messages" },
];

export const DENIED_PACKAGES_CONFIG: PackageEntry[] = [
  { packageName: "com.whatsapp", label: "WhatsApp" },
  { packageName: "com.whatsapp.w4b", label: "WhatsApp Business" },
  { packageName: "org.telegram.messenger", label: "Telegram" },
  { packageName: "com.instagram.android", label: "Instagram" },
  { packageName: "com.facebook.katana", label: "Facebook" },
  { packageName: "com.facebook.orca", label: "Messenger" },
  { packageName: "com.snapchat.android", label: "Snapchat" },
  { packageName: "com.slack", label: "Slack" },
  { packageName: "com.discord", label: "Discord" },
  { packageName: "com.twitter.android", label: "X / Twitter" },
];

export const MONITORED_PACKAGES_SET = new Set(
  ALLOWED_PACKAGES_CONFIG.map((entry) => entry.packageName.toLowerCase())
);

export const DENIED_PACKAGES_SET = new Set(
  DENIED_PACKAGES_CONFIG.map((entry) => entry.packageName.toLowerCase())
);

export function formatAppLabel(paymentApp: string): string {
  if (!paymentApp) return "SMS / Bank Alert";
  const lower = paymentApp.toLowerCase().trim();

  const match = ALLOWED_PACKAGES_CONFIG.find(
    (entry) => entry.packageName.toLowerCase() === lower
  );
  if (match) return match.label;

  const deniedMatch = DENIED_PACKAGES_CONFIG.find(
    (entry) => entry.packageName.toLowerCase() === lower
  );
  if (deniedMatch) return deniedMatch.label;

  if (lower.includes("messaging") || lower.includes("mms") || lower.includes("sms")) return "SMS Messages";
  if (lower.includes("phonepe") || lower.includes("paisa") || lower.includes("gpay")) return "PhonePe / GPay";
  if (lower.includes("paytm")) return "Paytm";
  if (lower.includes("kotak")) return "Kotak Mobile";
  if (lower.includes("hdfc")) return "HDFC Bank";
  if (lower.includes("sbi")) return "SBI";
  if (lower.includes("icici")) return "ICICI Bank";
  if (lower.includes("axis")) return "Axis Bank";

  if (lower.startsWith("com.") || lower.startsWith("net.") || lower.startsWith("in.")) {
    const parts = lower.split(".");
    const mainPart = parts[parts.length - 1] || parts[parts.length - 2] || "App";
    return mainPart.charAt(0).toUpperCase() + mainPart.slice(1);
  }

  return paymentApp;
}

