import {
  defaultWelcomeCategories,
  getGreeting,
  getWelcomeLayout,
  getWelcomeTiming,
  resetWelcomeForTests,
  selectWelcomeCategories,
  startWelcome,
} from "../welcomeState";

describe("welcome state logic, layout, and privacy", () => {
  beforeEach(() => {
    resetWelcomeForTests();
  });

  test("shows on first launch only within a process", () => {
    expect(startWelcome(true)).toBe(true);
    expect(startWelcome(true)).toBe(false);
  });

  test("a new process can show it again after reset", () => {
    expect(startWelcome(true)).toBe(true);
    resetWelcomeForTests();
    expect(startWelcome(true)).toBe(true);
  });

  test("onboarding skips welcome for the whole cold start", () => {
    expect(startWelcome(false)).toBe(false);
    expect(startWelcome(true)).toBe(false);
  });

  test.each([
    [4, "Sam", "Good morning, Sam"],
    [5, "Sam", "Good morning, Sam"],
    [11, "Sam", "Good morning, Sam"],
    [12, "Sam", "Good afternoon, Sam"],
    [16, "Sam", "Good afternoon, Sam"],
    [17, "Sam", "Good evening, Sam"],
    [23, "Sam", "Good evening, Sam"],
  ])("greeting at hour %i with name %s produces %s", (hour, name, expected) => {
    expect(getGreeting(hour, name)).toBe(expected);
  });

  test("empty or whitespace name omits comma and name", () => {
    expect(getGreeting(4, "")).toBe("Good morning");
    expect(getGreeting(12, "   ")).toBe("Good afternoon");
    expect(getGreeting(18, "  ")).toBe("Good evening");
  });

  test("normal timing is capped at 3.25 seconds total", () => {
    const timing = getWelcomeTiming(false);
    expect(timing.total).toBe(3250);
    expect(timing.hold + timing.exit).toBe(3250);
  });

  test("reduced motion timing is 800ms total (600ms hold + 200ms exit)", () => {
    const timing = getWelcomeTiming(true);
    expect(timing.hold).toBe(600);
    expect(timing.exit).toBe(200);
    expect(timing.total).toBe(800);
  });

  test.each([0, 1, 2, 3, 4, 5, 6])(
    "fallback to default categories with %i user categories always returns 6 tiles",
    (count) => {
      const userCats = defaultWelcomeCategories.slice(0, count).map((cat, idx) => ({
        ...cat,
        amount: (count - idx) * 100,
      }));
      const selected = selectWelcomeCategories(defaultWelcomeCategories, userCats);
      expect(selected).toHaveLength(6);
      selected.forEach((tile) => {
        expect(tile).toHaveProperty("emoji");
        expect(tile).toHaveProperty("color");
      });
    }
  );

  test.each([
    [360, 640],
    [412, 915],
    [600, 960],
  ])("sizes obey min/max rules at %ix%i", (width, height) => {
    const layout = getWelcomeLayout(width, height, 0);
    expect(layout.ring).toBeLessThanOrEqual(300);
    expect(layout.ring).toBeGreaterThan(0);
    expect(layout.coin).toBeCloseTo(layout.ring * 0.47, 1);
    expect(layout.tile).toBeGreaterThanOrEqual(40);
    expect(layout.tile).toBeLessThanOrEqual(60);
    expect(layout.edgeClearance).toBeGreaterThanOrEqual(12);
  });

  test.each([
    [360, 640],
    [412, 915],
    [600, 960],
  ])("orbit tiles never overlap the name or greeting area at %ix%i", (width, height) => {
    const layout = getWelcomeLayout(width, height, 0);
    const angles = [-120, -60, 0, 40, 140, 180];
    const nameTop = layout.ring + 28;

    angles.forEach((angle) => {
      const radians = (angle * Math.PI) / 180;
      const tileCenterY = layout.ring / 2 + layout.orbit * Math.sin(radians);
      const tileBottom = tileCenterY + layout.tile / 2;
      expect(tileBottom).toBeLessThan(nameTop);
    });
  });
});
