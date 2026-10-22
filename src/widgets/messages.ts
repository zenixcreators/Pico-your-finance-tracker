import { PicoState } from "./picoState";

const MESSAGES_BY_STATE: Record<PicoState, string[]> = {
  ERROR: [
    "Hmm, open MoneyOS to sync your status.",
    "Could not update widget. Tap to refresh.",
  ],
  FIRST_TIME: [
    "Let's set up your daily budget in MoneyOS.",
    "Ready to track your expenses smoothly.",
  ],
  NO_BUDGET: [
    "Set a daily target to unleash Pico.",
    "Configure a target in settings to track progress.",
  ],
  NO_SPENDING: [
    "Zero spends logged so far today. Calm start.",
    "Fresh start today. Keep it light.",
  ],
  UNDER_HIGH: [
    "Great pace today. Plenty of room left.",
    "Comfortably below target. Smooth sailing.",
  ],
  UNDER: [
    "Good control today. Staying on target.",
    "Looking balanced. Steady pace.",
  ],
  NEAR_LIMIT: [
    "Close to daily limit. Keep an eye out.",
    "Almost at target limit. Keep spends light.",
  ],
  SLIGHTLY_OVER: [
    "Slightly above today's target. Finish light.",
    "Just over daily limit. A light finish helps.",
  ],
  OVER: [
    "Over daily limit. Try to pause extra spends.",
    "Target exceeded today. Keep tomorrow light.",
  ],
  CRITICAL: [
    "Well over daily limit. Pause non-essentials.",
    "High spend day. Rest and reset tomorrow.",
  ],
  STREAK: [
    "On a roll! Consecutive days under target.",
    "Consistent control! Keep the streak going.",
  ],
  CELEBRATING: [
    "Outstanding control! Milestone reached.",
    "Fantastic balance! Budget target mastered.",
  ],
};

const PRIVACY_MESSAGES: Record<PicoState, string> = {
  ERROR: "Tap to sync MoneyOS.",
  FIRST_TIME: "Welcome to MoneyOS.",
  NO_BUDGET: "Set a daily target in settings.",
  NO_SPENDING: "Zero spends so far today.",
  UNDER_HIGH: "Comfortably within target.",
  UNDER: "Balanced spend today.",
  NEAR_LIMIT: "Approaching daily target.",
  SLIGHTLY_OVER: "Slightly above target.",
  OVER: "Above daily target.",
  CRITICAL: "Target exceeded today.",
  STREAK: "Consistent streak active.",
  CELEBRATING: "Target milestone reached.",
};

export function getWidgetMessage(
  state: PicoState,
  dayOfYear: number,
  privacyMode: boolean = false
): string {
  if (privacyMode) {
    return PRIVACY_MESSAGES[state] || PRIVACY_MESSAGES.NO_SPENDING;
  }

  const list = MESSAGES_BY_STATE[state] || MESSAGES_BY_STATE.NO_SPENDING;
  const index = Math.abs(dayOfYear) % list.length;
  return list[index];
}

export function getDayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}
