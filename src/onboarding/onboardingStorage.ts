import AsyncStorage from "@react-native-async-storage/async-storage";

const ONBOARDING_STEP_KEY = "@pico_onboarding_step";
const LEGACY_ONBOARDING_STEP_KEY = "@moneyos_onboarding_step";

export async function getSavedOnboardingStep(): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(ONBOARDING_STEP_KEY) ??
      await AsyncStorage.getItem(LEGACY_ONBOARDING_STEP_KEY);
    if (val) {
      const parsed = parseInt(val, 10);
      if (parsed >= 1 && parsed <= 5) {
        await AsyncStorage.setItem(ONBOARDING_STEP_KEY, String(parsed));
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return 1;
}

export async function saveOnboardingStep(step: number): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_STEP_KEY, String(step));
  } catch {
    // Ignore storage errors
  }
}

export async function clearSavedOnboardingStep(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([ONBOARDING_STEP_KEY, LEGACY_ONBOARDING_STEP_KEY]);
  } catch {
    // Ignore storage errors
  }
}
