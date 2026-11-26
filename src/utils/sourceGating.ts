import { MONITORED_PACKAGES_SET, DENIED_PACKAGES_SET } from "@/config/allowedPackages";

export function isPackageAllowed(
  packageName: string,
  isDebug: boolean = false,
  customMonitoredPackages?: string[]
): boolean {
  if (!packageName) return false;
  const norm = packageName.trim().toLowerCase();

  // Explicitly deny chat and social media apps
  if (DENIED_PACKAGES_SET.has(norm)) {
    return false;
  }

  // Shell test notifications & simulated notifications in debug build
  if ((norm === "com.android.shell" || norm === "simulated" || norm === "com.pico.simulated") && isDebug) {
    return true;
  }

  // Exact match against monitored packages set
  if (MONITORED_PACKAGES_SET.has(norm)) {
    return true;
  }

  // User-extendable custom monitored packages
  if (customMonitoredPackages && customMonitoredPackages.some((p) => p.trim().toLowerCase() === norm)) {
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
