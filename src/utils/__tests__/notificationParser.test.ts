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

    test("rejects incoming money messages even with typos like 'Recived'", () => {
      const userText = "Recived rs.25.00 in your kotak bank Ac 3532 from marri on 05-12-2026";
      const parsed = parseNotification(userText, "com.kotak.mbanking");
      expect(parsed).toBeNull();
    });

    test("rejects incoming money messages with 'recieved' or 'crdtd' typos", () => {
      const text1 = "Recieved Rs. 500 in your HDFC account from John.";
      const text2 = "Amt Rs. 1000 crdtd to A/C 9900 by UPI";
      expect(parseNotification(text1, "com.hdfcbank.android")).toBeNull();
      expect(parseNotification(text2, "com.sbi.upi")).toBeNull();
    });

    test("correctly parses outgoing debit message", () => {
      const userText = "debited rs.25.00 from your kotak bank Ac 3532 to marri on 05-12-2026";
      const parsed = parseNotification(userText, "com.kotak.mbanking");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(25);
      expect(parsed?.merchant).toBe("Marri");
    });
  });

  describe("Debit vs Credit Message Format Matrix", () => {
    const DEBIT_CASES = [
      { text: "debited rs.25.00 from your kotak bank Ac 3532 to marri on 05-12-2026", pkg: "com.kotak.mbanking", expectedAmount: 25, expectedMerchant: "Marri" },
      { text: "Rs 450.00 spent on your HDFC Debit Card xx1234 at Swiggy.", pkg: "com.hdfcbank.android", expectedAmount: 450, expectedMerchant: "Swiggy" },
      { text: "Paid Rs 1,200 to Zomato via UPI. Ref 12345678.", pkg: "com.phonepe.app", expectedAmount: 1200, expectedMerchant: "Zomato" },
      { text: "INR 350.00 transferred to Blinkit from A/C 9988.", pkg: "money.fi.app", expectedAmount: 350, expectedMerchant: "Blinkit" },
      { text: "Alert: Rs 899 deducted at Flipkart for order #456.", pkg: "com.hdfcbank.android", expectedAmount: 899, expectedMerchant: "Flipkart" },
      { text: "Your SBI A/C XX4321 was charged Rs 2,500.00 at Amazon India.", pkg: "com.sbi.upi", expectedAmount: 2500, expectedMerchant: "Amazon India" },
      { text: "ATM withdrawal of Rs 2,000 done at ICICI Bank ATM.", pkg: "com.icicibank.mobile", expectedAmount: 2000, expectedMerchant: "Icici Bank Atm" },
      { text: "Card xx5678 used at Shell Petrol Pump for Rs 500.", pkg: "com.axis.mobile", expectedAmount: 500, expectedMerchant: "Shell Petrol Pump" },
      { text: "Autopay debited: Rs. 999.00 towards Netflix Subscription.", pkg: "com.sbi.upi", expectedAmount: 999, expectedMerchant: "Netflix Subscription" },
      { text: "A/C 1234 Dr: Rs 150 at Tea Stall via PhonePe UPI.", pkg: "com.sbi.upi", expectedAmount: 150, expectedMerchant: "Tea Stall" },
    ];

    const CREDIT_CASES = [
      { text: "Recived rs.25.00 in your kotak bank Ac 3532 from marri on 05-12-2026", pkg: "com.kotak.mbanking" },
      { text: "Rs. 5,000.00 credited to A/C XX1234 on 05-Dec-2026.", pkg: "com.sbi.upi" },
      { text: "Your A/C XX5678 credited with Rs 75,000.00 towards Salary.", pkg: "com.hdfcbank.android" },
      { text: "Refund of Rs 450.00 credited for your Zomato order.", pkg: "com.phonepe.app" },
      { text: "Rs. 1,000 received from Rahul via Google Pay UPI.", pkg: "com.google.android.apps.nbu.paisa.user" },
      { text: "Amt Rs. 2,000 crdtd to A/C 9900.", pkg: "com.sbi.upi" },
      { text: "Rs 50 cashback credited to your wallet for recharge.", pkg: "net.one97.paytm" },
      { text: "Rs 2,500 deposited in your SBI account.", pkg: "com.sbi.upi" },
      { text: "Rs. 500 added to your Paytm Wallet from HDFC Bank.", pkg: "net.one97.paytm" },
      { text: "A/C XX1234 Cr: Rs 1,200 from Marri via UPI.", pkg: "com.sbi.upi" },
    ];

    test.each(DEBIT_CASES)("captures DEBIT: $text", ({ text, pkg, expectedAmount, expectedMerchant }) => {
      const parsed = parseNotification(text, pkg);
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(expectedAmount);
      if (expectedMerchant) {
        expect(parsed?.merchant.toLowerCase()).toContain(expectedMerchant.toLowerCase());
      }
    });

    test.each(CREDIT_CASES)("rejects CREDIT: $text", ({ text, pkg }) => {
      const parsed = parseNotification(text, pkg);
      expect(parsed).toBeNull();
    });
  });
});
