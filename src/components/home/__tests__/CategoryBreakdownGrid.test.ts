import {
  selectTopCategories,
  getCategoryStatusInfo,
} from "../CategoryBreakdownGrid";
import { CategoryBreakdown } from "@/state/MoneyStore";

describe("CategoryBreakdownGrid helper logic", () => {
  const mockCategories: CategoryBreakdown[] = [
    { id: "c1", name: "Grocery", emoji: "cart", color: "#34A853", monthlyBudget: 6000, amount: 504, percentage: 8, previousWeekAmount: 0 },
    { id: "c2", name: "Food", emoji: "restaurant", color: "#4285F4", monthlyBudget: 8500, amount: 1, percentage: 0, previousWeekAmount: 0 },
    { id: "c3", name: "Travel", emoji: "car", color: "#129EAF", monthlyBudget: 5000, amount: 0, percentage: 0, previousWeekAmount: 0 },
    { id: "c4", name: "Health", emoji: "medical", color: "#FBBC04", monthlyBudget: 3500, amount: 0, percentage: 0, previousWeekAmount: 0 },
    { id: "c5", name: "Shopping", emoji: "pricetag", color: "#A142F4", monthlyBudget: 4000, amount: 0, percentage: 0, previousWeekAmount: 0 },
    { id: "c6", name: "Bills", emoji: "flash", color: "#FA903E", monthlyBudget: 3000, amount: 0, percentage: 0, previousWeekAmount: 0 },
    { id: "c7", name: "Entertainment", emoji: "film", color: "#E52592", monthlyBudget: 2000, amount: 0, percentage: 0, previousWeekAmount: 0 },
    { id: "c8", name: "General", emoji: "briefcase", color: "#34A853", monthlyBudget: 0, amount: 0, percentage: 0, previousWeekAmount: 0 },
  ];

  describe("selectTopCategories layout and zero-spend fill", () => {
    test("handles empty category list or all zero-spend", () => {
      expect(selectTopCategories([]).hasAnySpend).toBe(false);

      const allZero = mockCategories.map((c) => ({ ...c, amount: 0 }));
      expect(selectTopCategories(allZero).hasAnySpend).toBe(false);
    });

    test("fills remaining slots with zero-spend categories up to 4 tiles", () => {
      const res = selectTopCategories(mockCategories);
      expect(res.hasAnySpend).toBe(true);
      expect(res.topCategories.length).toBe(4);
      // First 2 are spending (Grocery ₹504, Food ₹1)
      expect(res.topCategories[0].name).toBe("Grocery");
      expect(res.topCategories[1].name).toBe("Food");
      // Next 2 are filled zero-spend with budget (Travel ₹0, Health ₹0)
      expect(res.topCategories[2].name).toBe("Travel");
      expect(res.topCategories[3].name).toBe("Health");
      // Total 8 categories minus 4 shown = 4 extra
      expect(res.extraCount).toBe(4);
      expect(res.hasMore).toBe(true);
    });

    test("prefers zero-spend categories with budget over no budget", () => {
      const input: CategoryBreakdown[] = [
        { id: "c1", name: "Food", emoji: "restaurant", color: "#4285F4", monthlyBudget: 1000, amount: 100, percentage: 10, previousWeekAmount: 0 },
        { id: "c2", name: "General", emoji: "briefcase", color: "#34A853", monthlyBudget: 0, amount: 0, percentage: 0, previousWeekAmount: 0 },
        { id: "c3", name: "Travel", emoji: "car", color: "#129EAF", monthlyBudget: 5000, amount: 0, percentage: 0, previousWeekAmount: 0 },
      ];
      const res = selectTopCategories(input);
      expect(res.topCategories.length).toBe(3);
      expect(res.topCategories[0].name).toBe("Food");
      expect(res.topCategories[1].name).toBe("Travel"); // zero-spend with budget
      expect(res.topCategories[2].name).toBe("General"); // zero-spend without budget
      expect(res.extraCount).toBe(0);
    });

    test("orders spending categories: >= 100% first, then 80-99%, then rest, each by spend descending", () => {
      const spendingCategories: CategoryBreakdown[] = [
        { id: "c1", name: "Food", emoji: "restaurant", color: "#4285F4", monthlyBudget: 10000, amount: 2000, percentage: 20, previousWeekAmount: 0 },
        { id: "c2", name: "Grocery", emoji: "cart", color: "#34A853", monthlyBudget: 5000, amount: 4500, percentage: 90, previousWeekAmount: 0 }, // 80-99%
        { id: "c3", name: "Travel", emoji: "car", color: "#EA4335", monthlyBudget: 2000, amount: 2500, percentage: 125, previousWeekAmount: 0 }, // >= 100%
        { id: "c4", name: "Health", emoji: "medical", color: "#FBBC04", monthlyBudget: 3000, amount: 1000, percentage: 33, previousWeekAmount: 0 },
        { id: "c5", name: "Shopping", emoji: "pricetag", color: "#A142F4", monthlyBudget: 4000, amount: 500, percentage: 12, previousWeekAmount: 0 },
      ];

      const res = selectTopCategories(spendingCategories);
      expect(res.topCategories.length).toBe(4);
      // Travel (125%) first
      expect(res.topCategories[0].name).toBe("Travel");
      // Grocery (90%) second
      expect(res.topCategories[1].name).toBe("Grocery");
      // Food (2000) third
      expect(res.topCategories[2].name).toBe("Food");
      // Health (1000) fourth
      expect(res.topCategories[3].name).toBe("Health");
      expect(res.extraCount).toBe(1);
    });
  });

  describe("getCategoryStatusInfo status text and colors", () => {
    test("handles category with no budget set", () => {
      const cat: CategoryBreakdown = {
        id: "c-nobudget",
        name: "General",
        emoji: "briefcase",
        color: "#4285F4",
        monthlyBudget: 0,
        amount: 500,
        percentage: 0,
        previousWeekAmount: 0,
      };
      const info = getCategoryStatusInfo(cat);
      expect(info.statusText).toBeNull();
      expect(info.ringColor).toBe("#1A73E8");
      expect(info.statusColor).toBe("#5F6368");
    });

    test("handles < 80% budget spend (e.g. 79%)", () => {
      const cat: CategoryBreakdown = {
        id: "c-79",
        name: "Food",
        emoji: "restaurant",
        color: "#4285F4",
        monthlyBudget: 10000,
        amount: 7900,
        percentage: 79,
        previousWeekAmount: 0,
      };
      const info = getCategoryStatusInfo(cat);
      expect(info.ringColor).toBe("#1A73E8");
      expect(info.statusText).toBe("of ₹10,000");
      expect(info.statusColor).toBe("#5F6368");
    });

    test("handles 80% to 99% budget spend (80% and 99%)", () => {
      const cat80: CategoryBreakdown = {
        id: "c-80",
        name: "Food",
        emoji: "restaurant",
        color: "#4285F4",
        monthlyBudget: 10000,
        amount: 8000,
        percentage: 80,
        previousWeekAmount: 0,
      };
      const info80 = getCategoryStatusInfo(cat80);
      expect(info80.ringColor).toBe("#F9AB00");
      expect(info80.statusText).toBe("₹2,000 left");
      expect(info80.statusColor).toBe("#8A5300"); // Spec rule 6: #8A5300

      const cat99: CategoryBreakdown = {
        id: "c-99",
        name: "Food",
        emoji: "restaurant",
        color: "#4285F4",
        monthlyBudget: 10000,
        amount: 9900,
        percentage: 99,
        previousWeekAmount: 0,
      };
      const info99 = getCategoryStatusInfo(cat99);
      expect(info99.ringColor).toBe("#F9AB00");
      expect(info99.statusText).toBe("₹100 left");
      expect(info99.statusColor).toBe("#8A5300");
    });

    test("handles >= 100% over budget spend", () => {
      const catOver: CategoryBreakdown = {
        id: "c-over",
        name: "Food",
        emoji: "restaurant",
        color: "#4285F4",
        monthlyBudget: 10000,
        amount: 11500,
        percentage: 115,
        previousWeekAmount: 0,
      };
      const info = getCategoryStatusInfo(catOver);
      expect(info.ringColor).toBe("#D93025");
      expect(info.statusText).toBe("Over ₹1,500");
      expect(info.statusColor).toBe("#A50E0E"); // Spec rule 6: #A50E0E
    });
  });
});
