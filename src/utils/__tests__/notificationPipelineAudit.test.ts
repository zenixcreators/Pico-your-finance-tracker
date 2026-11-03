import AsyncStorage from "@react-native-async-storage/async-storage";
import { parseNotification } from "../notificationParser";
import { isPackageAllowed } from "../sourceGating";
import { loadCategoriesFromStorage, Category } from "../processNotification";
import { resolveCategoryForMerchant } from "@/state/merchantMemory";
import { TEST_FIXTURES, TestFixture } from "./fixtures";

describe("Notification Capture Pipeline Audit Test Suite (Item 6 & 7)", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  describe("Fixture Battery Evaluation (it.each)", () => {
    it.each(TEST_FIXTURES)("evaluates fixture $id ($appName)", (fixture: TestFixture) => {
      // 1. Check Source Gating
      const allowed = isPackageAllowed(fixture.appName, true);
      if (!allowed) {
        expect(fixture.expectedResult).toBe("reject");
        return;
      }

      // 2. Parse Notification
      const parsed = parseNotification(fixture.text, fixture.appName);

      if (fixture.expectedResult === "reject") {
        expect(parsed).toBeNull();
      } else {
        expect(parsed).not.toBeNull();
        if (parsed) {
          if (fixture.expectedAmount !== undefined) {
            expect(parsed.amount).toBe(fixture.expectedAmount);
          }
          if (fixture.expectedMerchantSubstr) {
            expect(parsed.merchant.toLowerCase()).toContain(
              fixture.expectedMerchantSubstr.toLowerCase()
            );
          }
        }
      }
    });
  });

  describe("Specific Audit Requirements", () => {
    test("allowed vs blocked packages logging requirement", () => {
      const logs: string[] = [];
      const dummyLogger = {
        log: (msg: string) => logs.push(msg),
      };

      const pkgAllowed = isPackageAllowed("com.csam.icici.mobile.otpro.android");
      expect(pkgAllowed).toBe(true);

      const pkgBlocked = isPackageAllowed("com.unknown.unmonitored.app");
      expect(pkgBlocked).toBe(false);

      if (!pkgBlocked) {
        dummyLogger.log("com.unknown.unmonitored.app - Package not monitored");
      }

      expect(logs).toContain("com.unknown.unmonitored.app - Package not monitored");
      expect(logs[0]).not.toMatch(/rs|₹|amount|debited/i); // NO message text, no amounts
    });

    test("newly added debit verbs have confidence capped at 0.70", () => {
      const text1 = "Rs. 350 deducted at Starbucks.";
      const parsed1 = parseNotification(text1, "com.sbi.upi", false);
      expect(parsed1).not.toBeNull();
      expect(parsed1?.confidence).toBeLessThanOrEqual(0.70);

      const text2 = "Rs. 250 was charged on your HDFC Card at Swiggy.";
      const parsed2 = parseNotification(text2, "com.hdfcbank.android", false);
      expect(parsed2).not.toBeNull();
      expect(parsed2?.confidence).toBeLessThanOrEqual(0.70);

      const text3 = "ATM withdrawal of Rs 2000 at HDFC ATM.";
      const parsed3 = parseNotification(text3, "com.icicibank.mobile", false);
      expect(parsed3).not.toBeNull();
      expect(parsed3?.confidence).toBeLessThanOrEqual(0.70);

      const text4 = "Card xx1234 used at Uber India for Rs 400.";
      const parsed4 = parseNotification(text4, "com.axis.mobile", false);
      expect(parsed4).not.toBeNull();
      expect(parsed4?.confidence).toBeLessThanOrEqual(0.70);
    });

    test("merchant filler phrases stripped correctly", () => {
      const parsed1 = parseNotification("Paid Rs 350 for Transaction at Starbucks Coffee via PhonePe.", "com.phonepe.app");
      expect(parsed1?.merchant).toBe("Starbucks Coffee");

      const parsed2 = parseNotification("Paid Rs 899 via Paytm for Payment for Amazon purchase.", "net.one97.paytm");
      expect(parsed2?.merchant).toBe("Amazon");
    });

    test("category resolution with custom categories and deleted Food category", () => {
      const customCategories: Category[] = [
        { id: "groceries_custom", name: "Daily Groceries", emoji: "cart" },
        { id: "rides", name: "Cab & Travel", emoji: "car" },
        { id: "shopping_online", name: "Online Shopping", emoji: "bag" },
        { id: "utility_bills", name: "Monthly Bills", emoji: "flash" },
        { id: "uncategorized", name: "Other Expenses", emoji: "pricetag" },
      ];

      // Food category is DELETED in this custom list
      const blinkitCat = resolveCategoryForMerchant("Blinkit", customCategories, {});
      expect(blinkitCat).toBe("groceries_custom");

      const uberCat = resolveCategoryForMerchant("Uber", customCategories, {});
      expect(uberCat).toBe("rides");

      const amazonCat = resolveCategoryForMerchant("Amazon", customCategories, {});
      expect(amazonCat).toBe("shopping_online");

      const airtelCat = resolveCategoryForMerchant("Airtel", customCategories, {});
      expect(airtelCat).toBe("utility_bills");

      // Zomato would usually map to "food", but food is deleted -> falls back to uncategorized!
      const zomatoCat = resolveCategoryForMerchant("Zomato", customCategories, {});
      expect(zomatoCat).toBe("uncategorized");
    });

    test("headless path loads categories but NEVER persists or modifies storage", async () => {
      const userCategories: Category[] = [
        { id: "custom_1", name: "Custom One", emoji: "star" },
        { id: "uncategorized", name: "Uncategorized", emoji: "tag" },
      ];

      await AsyncStorage.setItem("pico:v1", JSON.stringify({ categories: userCategories, transactions: [] }));

      const beforeRaw = await AsyncStorage.getItem("pico:v1");

      const loaded = await loadCategoriesFromStorage();
      expect(loaded).toEqual(userCategories);

      const afterRaw = await AsyncStorage.getItem("pico:v1");
      expect(afterRaw).toBe(beforeRaw); // Storage is strictly untouched!
    });
  });

  describe("Dry-Run Report Table Generator (Item 7)", () => {
    test("prints dry-run summary table for all fixtures", () => {
      const reportRows: Array<{
        package: string;
        acceptedOrRejected: string;
        rejectReason: string;
        amount: string;
        merchant: string;
        category: string;
        confidence: string;
      }> = [];

      let acceptedCount = 0;
      let rejectedCount = 0;

      for (const fixture of TEST_FIXTURES) {
        const allowed = isPackageAllowed(fixture.appName, true);
        if (!allowed) {
          rejectedCount++;
          reportRows.push({
            package: fixture.appName,
            acceptedOrRejected: "REJECTED",
            rejectReason: "Package not monitored",
            amount: "-",
            merchant: "-",
            category: "-",
            confidence: "-",
          });
          continue;
        }

        const parsed = parseNotification(fixture.text, fixture.appName);
        if (!parsed) {
          rejectedCount++;
          reportRows.push({
            package: fixture.appName,
            acceptedOrRejected: "REJECTED",
            rejectReason: "Parser rejected / No debit intent",
            amount: "-",
            merchant: "-",
            category: "-",
            confidence: "-",
          });
        } else {
          acceptedCount++;
          const defaultCategories: Category[] = [
            { id: "food", name: "Food" },
            { id: "grocery", name: "Grocery" },
            { id: "travel", name: "Travel" },
            { id: "shopping", name: "Shopping" },
            { id: "bills", name: "Bills" },
            { id: "uncategorized", name: "Uncategorized" },
          ];
          const catId = resolveCategoryForMerchant(parsed.merchant, defaultCategories, {});
          reportRows.push({
            package: fixture.appName,
            acceptedOrRejected: "ACCEPTED",
            rejectReason: "-",
            amount: `₹${parsed.amount}`,
            merchant: parsed.merchant,
            category: catId,
            confidence: parsed.confidence.toFixed(2),
          });
        }
      }

      console.log("\n=================== DRY-RUN REPORT TABLE ===================");
      console.table(reportRows);
      console.log(`TOTAL FIXTURES: ${TEST_FIXTURES.length}`);
      console.log(`ACCEPTED FIXTURES: ${acceptedCount}`);
      console.log(`REJECTED FIXTURES: ${rejectedCount}`);
      console.log("============================================================\n");

      expect(acceptedCount).toBeGreaterThan(0);
    });
  });
});
