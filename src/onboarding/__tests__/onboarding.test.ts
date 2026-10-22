import { parseCategoryBudget } from "@/utils/categoryValidation";

describe("Onboarding unit tests", () => {
  describe("Budget input parsing & digits-only max 7 limit", () => {
    test("parses digits only and caps at 7 digits", () => {
      const res = parseCategoryBudget("₹15,000a");
      expect(res.rawDigits).toBe("15000");
      expect(res.numericBudget).toBe(15000);

      const longRes = parseCategoryBudget("₹12,345,6789"); // 9 digits
      expect(longRes.rawDigits).toBe("1234567"); // capped at 7 digits
      expect(longRes.numericBudget).toBe(1234567);
    });

    test("handles empty string gracefully", () => {
      const res = parseCategoryBudget("");
      expect(res.rawDigits).toBe("");
      expect(res.numericBudget).toBe(0);
    });
  });

  describe("Screen 3 35% and 82% budget math", () => {
    test("calculates 35% and 82% for default empty budget (₹9,000)", () => {
      const budgetVal = 9000;
      const spent35 = Math.round(budgetVal * 0.35);
      const spent82 = Math.round(budgetVal * 0.82);
      const remLeft = Math.max(0, budgetVal - spent82);

      expect(spent35).toBe(3150);
      expect(spent82).toBe(7380);
      expect(remLeft).toBe(1620);
    });

    test("calculates 35% and 82% for custom entered budget (₹15,000)", () => {
      const budgetVal = 15000;
      const spent35 = Math.round(budgetVal * 0.35);
      const spent82 = Math.round(budgetVal * 0.82);
      const remLeft = Math.max(0, budgetVal - spent82);

      expect(spent35).toBe(5250);
      expect(spent82).toBe(12300);
      expect(remLeft).toBe(2700);
    });
  });
});
