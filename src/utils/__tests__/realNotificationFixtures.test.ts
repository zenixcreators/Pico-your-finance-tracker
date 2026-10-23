import fs from "fs";
import path from "path";
import { parseNotification } from "@/utils/notificationParser";

describe("Phase 4: Real Anonymized Notification Fixtures Test Suite", () => {
  const fixturesDir = path.join(__dirname, "../__fixtures__/real");

  test("runs all json fixtures in real folder (passes if empty)", () => {
    if (!fs.existsSync(fixturesDir)) {
      expect(true).toBe(true);
      return;
    }

    const files = fs.readdirSync(fixturesDir).filter((f) => f.endsWith(".json"));
    if (files.length === 0) {
      expect(true).toBe(true);
      return;
    }

    for (const file of files) {
      const filePath = path.join(fixturesDir, file);
      const content = fs.readFileSync(filePath, "utf8");
      const fixture = JSON.parse(content);

      if (fixture.text && fixture.appName) {
        const result = parseNotification(fixture.text, fixture.appName);
        console.log(`[Real Fixture ${file}]:`, result);
        expect(result).toBeDefined();
      }
    }
  });
});
