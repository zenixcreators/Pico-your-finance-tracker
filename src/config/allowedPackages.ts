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
  {
    packageName: "com.phonepe.app",
    label: "PhonePe", // TODO(verify)
  },
  {
    packageName: "com.google.android.apps.nfc.phone",
    label: "Google Pay (Unverified)", // TODO(verify) check with: adb shell pm list packages
  },
  {
    packageName: "net.one97.paytm",
    label: "Paytm", // TODO(verify)
  },
  {
    packageName: "com.sbi.upi",
    label: "BHIM SBI Pay", // TODO(verify)
  },
  {
    packageName: "com.hdfcbank.payzapp",
    label: "PayZapp (HDFC)", // TODO(verify)
  },
  {
    packageName: "com.icicibank.mobilebanking",
    label: "iMobile (ICICI)", // TODO(verify)
  },
  {
    packageName: "com.axis.mobile",
    label: "Axis Mobile", // TODO(verify)
  },
  {
    packageName: "com.dreamplug.credapp",
    label: "CRED", // TODO(verify)
  },
  {
    packageName: "com.kotak.mbanking",
    label: "Kotak Mobile", // TODO(verify)
  },
  {
    packageName: "com.indusind.mobile",
    label: "IndusMobile", // TODO(verify)
  },
];
