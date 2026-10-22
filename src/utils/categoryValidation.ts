export type CategoryValidationResult = {
  isValid: boolean;
  trimmedName: string;
  error?: string;
};

export function validateCategoryName(
  inputName: string,
  existingCategories: Array<{ id: string; name: string }>,
  currentCategoryId?: string
): CategoryValidationResult {
  const trimmedName = inputName.trim();

  if (trimmedName.length === 0) {
    return { isValid: false, trimmedName: "" };
  }

  if (trimmedName.length < 2) {
    return { isValid: false, trimmedName };
  }

  if (trimmedName.length > 20) {
    return { isValid: false, trimmedName: trimmedName.slice(0, 20) };
  }

  const lowerTrimmed = trimmedName.toLowerCase();
  const isDuplicate = existingCategories.some(
    (cat) =>
      cat.id !== currentCategoryId &&
      cat.name.trim().toLowerCase() === lowerTrimmed
  );

  if (isDuplicate) {
    return {
      isValid: false,
      trimmedName,
      error: "You already have a category with this name",
    };
  }

  return { isValid: true, trimmedName };
}

export function parseCategoryBudget(input: string): {
  rawDigits: string;
  numericBudget: number;
} {
  const rawDigits = (input || "").replace(/[^\d]/g, "").slice(0, 7);
  const numericBudget = rawDigits.length > 0 ? parseInt(rawDigits, 10) : 0;

  return {
    rawDigits,
    numericBudget,
  };
}
