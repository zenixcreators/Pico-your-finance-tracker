function getBudgetStatusColor(spent: number, budget: number): string {
  if (budget <= 0) return "#1A73E8"; // Default blue
  const ratio = spent / budget;
  if (ratio >= 1.0) return "#D93025"; // Red at 100%+
  if (ratio >= 0.8) return "#F9AB00"; // Amber at 80%+
  return "#1A73E8";                   // Blue <80%
}

describe("Phase 6 / Budget Status & Month Boundary", () => {
  test("budget status thresholds: <80% blue, 80-99% amber, 100%+ red", () => {
    expect(getBudgetStatusColor(500, 1000)).toBe("#1A73E8"); // 50% -> Blue
    expect(getBudgetStatusColor(800, 1000)).toBe("#F9AB00"); // 80% -> Amber
    expect(getBudgetStatusColor(1000, 1000)).toBe("#D93025"); // 100% -> Red
    expect(getBudgetStatusColor(1200, 1000)).toBe("#D93025"); // 120% -> Red
  });

  test("month boundary handles last day 23:59 vs first day 00:00 correctly", () => {
    const lastDayFeb = new Date(2026, 1, 28, 23, 59, 59); // Feb 28, 23:59:59 local time
    const firstDayMar = new Date(2026, 2, 1, 0, 0, 0);     // Mar 01, 00:00:00 local time

    const isFeb = (d: Date) => d.getFullYear() === 2026 && d.getMonth() === 1;
    const isMar = (d: Date) => d.getFullYear() === 2026 && d.getMonth() === 2;

    expect(isFeb(lastDayFeb)).toBe(true);
    expect(isMar(lastDayFeb)).toBe(false);

    expect(isMar(firstDayMar)).toBe(true);
    expect(isFeb(firstDayMar)).toBe(false);
  });
});
