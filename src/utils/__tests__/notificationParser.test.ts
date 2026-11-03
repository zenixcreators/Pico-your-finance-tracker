import { parseNotification, parseRefund } from "../notificationParser";
import { isPackageAllowed } from "../sourceGating";
import { TEST_FIXTURES } from "./fixtures";

describe("Notification Parser (Phase 2)", () => {
  test("runs parser across synthetic fixtures battery (40+ cases)", () => {
    for (const fixture of TEST_FIXTURES) {
      if (!isPackageAllowed(fixture.appName, true)) {
        expect(fixture.expectedResult).toBe("reject");
        continue;
      }

      const parsed = parseNotification(fixture.text, fixture.appName);

      if (fixture.expectedResult === "reject") {
        if (parsed !== null) {
          console.error(`Expected reject for ${fixture.id}, but got:`, parsed);
        }
        expect({ id: fixture.id, result: parsed }).toEqual({ id: fixture.id, result: null });
      } else {
        if (parsed === null) {
          console.error(`Expected accept for ${fixture.id}, but got null for text:`, fixture.text);
        }
        expect({ id: fixture.id, isParsed: !!parsed }).toEqual({ id: fixture.id, isParsed: true });

        if (parsed) {
          if (fixture.expectedAmount !== undefined) {
            expect({ id: fixture.id, amount: parsed.amount }).toEqual({ id: fixture.id, amount: fixture.expectedAmount });
          }
          if (fixture.expectedMerchantSubstr) {
            expect(parsed.merchant.toLowerCase()).toContain(
              fixture.expectedMerchantSubstr.toLowerCase()
            );
          }
          if (fixture.expectedConfidenceBand === "high") {
            expect(parsed.confidence).toBeGreaterThanOrEqual(0.65);
          } else if (fixture.expectedConfidenceBand === "medium") {
            expect(parsed.confidence).toBeLessThan(0.75);
          }
        }
      }
    }
  });

  describe("parseRefund", () => {
    test("detects refund message correctly", () => {
      const refund = parseRefund(
        "Refund of ₹450.00 processed for Zomato order. Ref 991122.",
        "com.phonepe.app"
      );
      expect(refund).not.toBeNull();
      expect(refund?.amount).toBe(450);
      expect(refund?.merchant.toLowerCase()).toContain("zomato");
    });

    test("detects reversal message correctly", () => {
      const reversal = parseRefund(
        "Reversal of Rs. 1200 completed for Uber ride.",
        "com.sbi.upi"
      );
      expect(reversal).not.toBeNull();
      expect(reversal?.amount).toBe(1200);
      expect(reversal?.merchant.toLowerCase()).toContain("uber");
    });

    test("ignores cashback and salary credits", () => {
      const cashback = parseRefund(
        "You earned cashback of ₹50 on Paytm!",
        "net.one97.paytm"
      );
      expect(cashback).toBeNull();

      const salary = parseRefund(
        "Salary of Rs. 80,000 credited to account.",
        "com.hdfcbank.android"
      );
      expect(salary).toBeNull();
    });
  });

  describe("Parser Rules (Item 4)", () => {
    test("amount tied to debit verb when balance is present", () => {
      const text = "Your available balance is Rs 5,000. Rs 250 debited at Swiggy.";
      const parsed = parseNotification(text, "PhonePe");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(250); // Tied to 'debited', not balance 5000
    });

    test("fees, balances, and titles with amounts", () => {
      const text = "Paid Rs 500 to Starbucks. Convenience fee Rs 10 charged.";
      const parsed = parseNotification(text, "PhonePe");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(500); // Main debit amount, not fee 10
    });

    test("payment mentioning cashback extracts payment amount", () => {
      const text = "Paid Rs 600 to Zomato. Earned Rs 30 cashback.";
      const parsed = parseNotification(text, "PhonePe");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(600); // Outgoing payment amount
    });

    test("ambiguity sets amountAmbiguous to true", () => {
      const text = "Paid Rs 300 or Rs 500 to Swiggy";
      const parsed = parseNotification(text, "PhonePe");
      expect(parsed).not.toBeNull();
      expect(parsed?.amountAmbiguous).toBe(true);
    });
  });
});
