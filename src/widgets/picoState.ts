import { PICO_CONFIG } from "./picoConfig";
import { PicoMood } from "./picoAssets";

export type PicoState =
  | "ERROR"
  | "FIRST_TIME"
  | "NO_BUDGET"
  | "NO_SPENDING"
  | "UNDER_HIGH"
  | "UNDER"
  | "NEAR_LIMIT"
  | "SLIGHTLY_OVER"
  | "OVER"
  | "CRITICAL"
  | "STREAK"
  | "CELEBRATING";

export type EvaluatorInputs = {
  dataError?: boolean;
  hasAnyTransactions?: boolean;
  todaySpend: number;
  dailyTarget: number;
  consecutiveDaysAtOrUnderTarget?: number;
  isFirstDayOfMonth?: boolean;
  prevMonthUnderBudget?: boolean;
};

export type EvaluatorResult = {
  state: PicoState;
  mood: PicoMood;
  ratio: number;
};

export function evaluatePicoState(inputs: EvaluatorInputs): EvaluatorResult {
  // 1. ERROR: missing payload, unparseable, or invalid schema
  if (inputs.dataError) {
    return { state: "ERROR", mood: "confused", ratio: 0 };
  }

  const {
    hasAnyTransactions = false,
    todaySpend,
    dailyTarget,
    consecutiveDaysAtOrUnderTarget = 0,
    isFirstDayOfMonth = false,
    prevMonthUnderBudget = false,
  } = inputs;

  // 2. FIRST_TIME: no transactions ever and no budget
  if (!hasAnyTransactions && dailyTarget <= 0) {
    return { state: "FIRST_TIME", mood: "curious", ratio: 0 };
  }

  // 3. NO_BUDGET: no daily target set
  if (dailyTarget <= 0) {
    return { state: "NO_BUDGET", mood: "curious", ratio: 0 };
  }

  // Calculate ratio
  const ratio = todaySpend / dailyTarget;

  // 4. CELEBRATING: 7-day streak OR first day of a month after finishing previous month under budget
  if (
    consecutiveDaysAtOrUnderTarget >= 7 ||
    (isFirstDayOfMonth && prevMonthUnderBudget)
  ) {
    return { state: "CELEBRATING", mood: "celebrating", ratio };
  }

  // 5. STREAK: ratio <= 1.00 and streak >= 3
  if (ratio <= 1.00 && consecutiveDaysAtOrUnderTarget >= PICO_CONFIG.STREAK_MIN_DAYS) {
    return { state: "STREAK", mood: "proud", ratio };
  }

  // 6. NO_SPENDING: today is 0
  if (todaySpend <= 0) {
    return { state: "NO_SPENDING", mood: "calm", ratio: 0 };
  }

  // 7. Ratio threshold evaluation
  if (ratio <= PICO_CONFIG.UNDER_HIGH_RATIO) {
    return { state: "UNDER_HIGH", mood: "happy", ratio };
  }
  if (ratio <= PICO_CONFIG.UNDER_RATIO) {
    return { state: "UNDER", mood: "satisfied", ratio };
  }
  if (ratio <= PICO_CONFIG.NEAR_LIMIT_RATIO) {
    return { state: "NEAR_LIMIT", mood: "worried", ratio };
  }
  if (ratio <= PICO_CONFIG.SLIGHTLY_OVER_RATIO) {
    return { state: "SLIGHTLY_OVER", mood: "surprised", ratio };
  }
  if (ratio <= PICO_CONFIG.OVER_RATIO) {
    return { state: "OVER", mood: "exhausted", ratio };
  }

  return { state: "CRITICAL", mood: "exhausted", ratio };
}
