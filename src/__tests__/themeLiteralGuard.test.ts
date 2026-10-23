import fs from "fs";
import path from "path";

describe("Phase 4: Theme Token Literal Guard", () => {
  const filesToCheck = [
    path.join(__dirname, "../components/edit-expense/EditExpenseSheet.tsx"),
    path.join(__dirname, "../components/edit-expense/DatePickerModal.tsx"),
    path.join(__dirname, "../screens/ReviewInboxScreen.tsx"),
  ];

  const colorLiteralRegex = /#(?:[0-9a-fA-F]{3,4}){1,2}\b|rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+/gi;

  filesToCheck.forEach((filePath) => {
    test(`file ${path.basename(filePath)} contains no hardcoded color literals`, () => {
      const content = fs.readFileSync(filePath, "utf8");
      const matches = content.match(colorLiteralRegex) || [];

      expect(matches).toEqual([]);
    });
  });
});
