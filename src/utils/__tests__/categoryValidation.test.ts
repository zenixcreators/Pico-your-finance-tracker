import {
  validateCategoryName,
  parseCategoryBudget,
} from "../categoryValidation";

describe("categoryValidation helper", () => {
  const existing = [
    { id: "cat-1", name: "Food" },
    { id: "cat-2", name: "Grocery" },
    { id: "cat-3", name: "Travel" },
  ];

  describe("validateCategoryName", () => {
    test("validates valid new category name", () => {
      const res = validateCategoryName("  Shopping  ", existing);
      expect(res.isValid).toBe(true);
      expect(res.trimmedName).toBe("Shopping");
      expect(res.error).toBeUndefined();
    });

    test("flags case-insensitive duplicate category name", () => {
      const res = validateCategoryName("food", existing);
      expect(res.isValid).toBe(false);
      expect(res.error).toBe("You already have a category with this name");
    });

    test("allows same name when editing current category ID", () => {
      const res = validateCategoryName("Food", existing, "cat-1");
      expect(res.isValid).toBe(true);
      expect(res.error).toBeUndefined();
    });

    test("enforces max 20 character limit and min 2 chars", () => {
      const tooShort = validateCategoryName("F", existing);
      expect(tooShort.isValid).toBe(false);

      const exact20 = validateCategoryName("12345678901234567890", existing);
      expect(exact20.isValid).toBe(true);

      const over20 = validateCategoryName("123456789012345678901", existing);
      expect(over20.isValid).toBe(false);
    });
  });

  describe("parseCategoryBudget", () => {
    test("strips non-digits and caps at 7 digits", () => {
      const res = parseCategoryBudget("₹12,345abc6789");
      expect(res.rawDigits).toBe("1234567");
      expect(res.numericBudget).toBe(1234567);
    });

    test("handles empty string as zero budget", () => {
      const res = parseCategoryBudget("");
      expect(res.rawDigits).toBe("");
      expect(res.numericBudget).toBe(0);
    });
  });
});
