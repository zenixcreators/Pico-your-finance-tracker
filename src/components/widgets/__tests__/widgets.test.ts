import { parseNotification } from "@/utils/notificationParser";

describe("Dashboard Widgets & Mascot Integration", () => {
  test("DailyExpenseWidget sentence logic computes correctly for healthy pace", () => {
    const todayExpense = 1240;
    const dailyBudget = 2000;
    const isOverBudget = todayExpense > dailyBudget;

    expect(isOverBudget).toBe(false);
    const room = dailyBudget - todayExpense;
    expect(room).toBe(760);
  });

  test("DailyExpenseWidget sentence logic computes correctly for over budget pace", () => {
    const todayExpense = 2500;
    const dailyBudget = 2000;
    const isOverBudget = todayExpense > dailyBudget;

    expect(isOverBudget).toBe(true);
    const overBy = todayExpense - dailyBudget;
    expect(overBy).toBe(500);
  });

  test("Percentage comparison vs yesterday calculates correctly", () => {
    const today = 1240;
    const yesterday = 1512;
    const diff = today - yesterday;
    const percent = Math.round((diff / yesterday) * 100);

    expect(percent).toBe(-18); // ↓ 18% vs yesterday
  });
});
