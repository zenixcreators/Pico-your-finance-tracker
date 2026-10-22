import AsyncStorage from "@react-native-async-storage/async-storage";
import { transactionRepository } from "../state/transactionRepository";

const STORAGE_KEY = "pico:v1";

export type PicoWidgetPayload = {
  version: number;
  timestamp: number;
  dailyTarget: number;
  monthlyBudget: number;
  monthSpent: number;
  privacyMode: boolean;
  firstTime: boolean;
  hasAnyTransactions: boolean;
  consecutiveDaysAtOrUnderTarget: number;
  prevMonthUnderBudget: boolean;
  dailyTotals: Record<string, number>;
};

function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function buildPicoWidgetPayload(): Promise<PicoWidgetPayload> {
  const allTxs = await transactionRepository.getAll();

  // Filter only confirmed transactions
  const confirmed = allTxs.filter(
    (t: any) => !t.status || t.status === "confirmed"
  );

  const hasAnyTransactions = confirmed.length > 0;

  // Read settings from storage directly (pico:v1)
  let dailyLimit = 0;
  let monthlyBudget = 0;
  let privacyMode = false;

  try {
    const rawState = await AsyncStorage.getItem(STORAGE_KEY);
    if (rawState) {
      const parsed = JSON.parse(rawState);
      if (parsed && parsed.settings) {
        dailyLimit = Number(parsed.settings.dailyLimit) || 0;
        monthlyBudget = Number(parsed.settings.monthlyBudget) || 0;
        privacyMode = Boolean(parsed.settings.privacyMode);
      }
    }
  } catch (e) {
    // Fallback to default
  }

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  // Daily target calculation
  let dailyTarget = 0;
  if (dailyLimit > 0) {
    dailyTarget = dailyLimit;
  } else if (monthlyBudget > 0) {
    const rawTarget = Math.floor(monthlyBudget / daysInMonth);
    dailyTarget = Math.floor(rawTarget / 10) * 10;
  }

  // Build dailyTotals dictionary for last 7 local days
  const dailyTotals: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = formatLocalDateKey(d);
    dailyTotals[key] = 0;
  }

  // Populate net spend in dailyTotals & calculate monthSpent
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  let monthSpent = 0;

  // Date of first confirmed transaction
  let earliestTxTime: number | null = null;

  confirmed.forEach((tx: any) => {
    const txDate = new Date(tx.timestamp);
    const txTime = txDate.getTime();
    if (earliestTxTime === null || txTime < earliestTxTime) {
      earliestTxTime = txTime;
    }

    const netAmount = Math.max(
      0,
      (Number(tx.amount) || 0) - (Number(tx.refundedAmount) || 0)
    );

    // Sum current month spent
    if (txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth) {
      monthSpent += netAmount;
    }

    // Populate dailyTotals for last 7 days
    const key = formatLocalDateKey(txDate);
    if (key in dailyTotals) {
      dailyTotals[key] += netAmount;
    }
  });

  // Calculate streak: consecutive COMPLETED days (going back from yesterday)
  let consecutiveDaysAtOrUnderTarget = 0;
  if (dailyTarget > 0 && earliestTxTime !== null) {
    const earliestDateKey = formatLocalDateKey(new Date(earliestTxTime));
    let checkDate = new Date(now);
    checkDate.setDate(now.getDate() - 1); // Start from yesterday

    while (true) {
      const key = formatLocalDateKey(checkDate);

      // Stop if date is before the earliest transaction
      if (key < earliestDateKey) {
        break;
      }

      // Calculate net spend for checkDate across all confirmed transactions
      let daySpend = 0;
      confirmed.forEach((tx: any) => {
        const dKey = formatLocalDateKey(new Date(tx.timestamp));
        if (dKey === key) {
          daySpend += Math.max(
            0,
            (Number(tx.amount) || 0) - (Number(tx.refundedAmount) || 0)
          );
        }
      });

      if (daySpend <= dailyTarget) {
        consecutiveDaysAtOrUnderTarget++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break; // Stop at first day over target
      }
    }
  }

  // Previous month under budget status
  let prevMonthUnderBudget = false;
  if (monthlyBudget > 0) {
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();

    let prevMonthSpent = 0;
    confirmed.forEach((tx: any) => {
      const d = new Date(tx.timestamp);
      if (d.getFullYear() === prevYear && d.getMonth() === prevMonth) {
        prevMonthSpent += Math.max(
          0,
          (Number(tx.amount) || 0) - (Number(tx.refundedAmount) || 0)
        );
      }
    });

    prevMonthUnderBudget = prevMonthSpent > 0 && prevMonthSpent <= monthlyBudget;
  }

  const firstTime = !hasAnyTransactions && dailyTarget <= 0;

  return {
    version: 1,
    timestamp: Date.now(),
    dailyTarget,
    monthlyBudget,
    monthSpent,
    privacyMode,
    firstTime,
    hasAnyTransactions,
    consecutiveDaysAtOrUnderTarget,
    prevMonthUnderBudget,
    dailyTotals,
  };
}
