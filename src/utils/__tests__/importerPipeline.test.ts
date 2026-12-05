import {
  parseSmsLine,
  parseDateInfo,
  detectDebitAmount,
  detectReferenceId,
  processCsvRowsToCandidates,
  extractTransactionsFromText,
  classifyDuplicateStatus,
  formatMonthYearLabel,
} from "../importerUtils";
import { Transaction } from "@/state/transactionRepository";

describe("Unified Import Pipeline Test Suite", () => {
  describe("1. Debit & Credit Extraction Rules", () => {
    test("PhonePe debit screenshot text extracts amount and merchant", () => {
      const text = "Paid ₹450 to Starbucks Coffee on 18-Aug-2026. Txn ID: 987654321012";
      const res = parseSmsLine(text);
      expect(res).not.toBeNull();
      expect(res?.amount).toBe(450);
      expect(res?.merchant).toBe("Starbucks Coffee");
      expect(res?.referenceId).toBe("987654321012");
    });

    test("Google Pay debit text extracts amount and merchant", () => {
      const text = "Paid ₹1,200 to Swiggy on 15 Aug 2026";
      const res = parseSmsLine(text);
      expect(res).not.toBeNull();
      expect(res?.amount).toBe(1200);
      expect(res?.merchant).toBe("Swiggy");
    });

    test("Ignores credits, salary, deposits, and account balances", () => {
      const salaryText = "Salary of Rs. 85,000 credited to A/C xx1234 on 01-Aug-2026";
      const res = parseSmsLine(salaryText);
      expect(res?.isCredit).toBe(true);

      const balText = "Available balance in A/C xx1234 is Rs. 45,000 as of 18-Aug-2026";
      const amtInfo = detectDebitAmount(balText);
      expect(amtInfo.amount).toBeNull();
    });

    test("Receipts containing multiple amounts select final total", () => {
      const receiptText = "Subtotal: Rs 300\nTax: Rs 50\nTotal Paid: Rs 350\nBalance: Rs 5000";
      const amtInfo = detectDebitAmount(receiptText);
      expect(amtInfo.amount).toBe(350);
    });
  });

  describe("2. Historical Date & Accounting Month Rules", () => {
    test("August transaction imported in October preserves August timestamp & YYYY-MM", () => {
      const text = "Paid ₹600 to Uber on 18-Aug-2026";
      const dateInfo = parseDateInfo(text, "ocr");

      expect(dateInfo.detectedMonth).toBe("2026-08");
      expect(new Date(dateInfo.timestamp).getMonth()).toBe(7); // August = Month 7 (0-indexed)
      expect(formatMonthYearLabel(dateInfo.detectedMonth)).toBe("Aug 2026");
    });

    test("Missing exact day uses month and flags day missing", () => {
      const text = "Uber Rides Aug 2026";
      const dateInfo = parseDateInfo(text, "ocr");

      expect(dateInfo.detectedMonth).toBe("2026-08");
      expect(dateInfo.isDayMissing).toBe(true);
      expect(dateInfo.dateConfidence).toBe("medium");
    });

    test("Missing date sets isDateMissing flag and low confidence", () => {
      const text = "Paid ₹300 to Zomato";
      const dateInfo = parseDateInfo(text, "ocr");

      expect(dateInfo.isDateMissing).toBe(true);
      expect(dateInfo.dateConfidence).toBe("low");
    });
  });

  describe("3. CSV & Bank Statement Support", () => {
    test("Processes CSV rows with separate Debit and Credit columns correctly", () => {
      const rows = [
        { Date: "18-Aug-2026", Description: "Starbucks", Debit: "350.00", Credit: "" },
        { Date: "19-Aug-2026", Description: "Salary Credit", Debit: "", Credit: "50000.00" },
        { Date: "20-Aug-2026", Description: "Swiggy", Debit: "450.00", Credit: "0" },
      ];

      const mapping = {
        date: "Date",
        merchant: "Description",
        debit: "Debit",
        credit: "Credit",
        amount: null,
        category: null,
        notes: null,
        paymentApp: null,
      };

      const result = processCsvRowsToCandidates(rows, mapping, []);
      expect(result.candidates.length).toBe(2);
      expect(result.skipped.length).toBe(1);
      expect(result.skipped[0].reason).toContain("Credit / Income");
      expect(result.candidates[0].amount).toBe(350);
      expect(result.candidates[1].amount).toBe(450);
      expect(result.detectedMonthRange).toBe("Aug 2026");
    });
  });

  describe("4. Duplicate Classification", () => {
    test("Identifies duplicate reference number / UTR as exact duplicate", () => {
      const existingTxs: Transaction[] = [
        {
          id: "tx-101",
          amount: 500,
          merchant: "Amazon",
          reason: "Order",
          categoryId: "shopping",
          paymentApp: "UPI",
          timestamp: "2026-08-18T10:00:00.000Z",
          status: "confirmed",
          utr: "987654321012",
          updatedAt: "2026-08-18T10:00:00.000Z",
        },
      ];

      const dupStatus = classifyDuplicateStatus(
        { merchant: "Amazon IN", amount: 500, timestamp: "2026-08-18T10:00:00.000Z", referenceId: "987654321012" },
        existingTxs
      );

      expect(dupStatus.duplicateStatus).toBe("exact_duplicate");
      expect(dupStatus.existingId).toBe("tx-101");
    });

    test("Identifies matching merchant, amount, and close date as exact or possible duplicate", () => {
      const existingTxs: Transaction[] = [
        {
          id: "tx-102",
          amount: 450,
          merchant: "Swiggy",
          reason: "Food",
          categoryId: "food",
          paymentApp: "GPay",
          timestamp: "2026-08-18T10:00:00.000Z",
          status: "confirmed",
          updatedAt: "2026-08-18T10:00:00.000Z",
        },
      ];

      const dupExact = classifyDuplicateStatus(
        { merchant: "Swiggy", amount: 450, timestamp: "2026-08-18T10:00:00.000Z" },
        existingTxs
      );
      expect(dupExact.duplicateStatus).toBe("exact_duplicate");

      const dupPossible = classifyDuplicateStatus(
        { merchant: "Swiggy Orders", amount: 450, timestamp: "2026-08-19T10:00:00.000Z" },
        existingTxs
      );
      expect(dupPossible.duplicateStatus).toBe("possible_duplicate");
    });
  });

  describe("5. End-to-End Monthly Integration", () => {
    test("Transaction dated August appears in August monthly transactions even when approved in October", () => {
      const rawText = "Paid ₹850 to Apollo Pharmacy on 18-Aug-2026";
      const result = extractTransactionsFromText(rawText, []);

      expect(result.candidates.length).toBe(1);
      const cand = result.candidates[0];

      expect(cand.amount).toBe(850);
      expect(cand.merchant).toBe("Apollo Pharmacy");
      expect(cand.timestamp).toContain("2026-08-18");

      // Verify August date filtering logic
      const selectedAugustMonth = new Date(2026, 7, 1); // August 2026
      const selectedOctoberMonth = new Date(2026, 9, 1); // October 2026

      const candDate = new Date(cand.timestamp);

      const isInAugust =
        candDate.getFullYear() === selectedAugustMonth.getFullYear() &&
        candDate.getMonth() === selectedAugustMonth.getMonth();

      const isInOctober =
        candDate.getFullYear() === selectedOctoberMonth.getFullYear() &&
        candDate.getMonth() === selectedOctoberMonth.getMonth();

      expect(isInAugust).toBe(true);
      expect(isInOctober).toBe(false);
    });

    test("Pico pipe-delimited exported data parses exact timestamp, merchant, category, amount, and payment app", () => {
      const exportText = `2026-09-28T05:55:07.326Z | Mac EMI | flash Bills | ₹13500 | PhonePe\n2026-09-28T11:56:23.294Z | Super mart | cart Grocery | ₹60 | PhonePe\n2026-10-02T07:24:17.122Z | Uber | car Travel | ₹22 | Cash`;
      const result = extractTransactionsFromText(exportText, []);

      expect(result.candidates.length).toBe(3);

      expect(result.candidates[0].timestamp).toBe("2026-09-28T05:55:07.326Z");
      expect(result.candidates[0].merchant).toBe("Mac EMI");
      expect(result.candidates[0].categoryId).toBe("bills");
      expect(result.candidates[0].amount).toBe(13500);
      expect(result.candidates[0].paymentApp).toBe("PhonePe");

      expect(result.candidates[1].timestamp).toBe("2026-09-28T11:56:23.294Z");
      expect(result.candidates[1].categoryId).toBe("grocery");
      expect(result.candidates[1].amount).toBe(60);

      expect(result.candidates[2].timestamp).toBe("2026-10-02T07:24:17.122Z");
      expect(result.candidates[2].categoryId).toBe("travel");
      expect(result.candidates[2].amount).toBe(22);
    });

    test("Pico CSV export re-imports categories dynamically including custom and standard categories", () => {
      const mockCategories = [
        { id: "food", name: "Food & Dining", emoji: "food" },
        { id: "travel", name: "Travel", emoji: "travel" },
        { id: "bills", name: "Bills & Utilities", emoji: "bills" },
        { id: "cat-gym", name: "Gym & Fitness", emoji: "fitness" },
      ];

      const csvRows = [
        { Date: "2026-10-01T10:00:00.000Z", Merchant: "Zomato", Category: "Food & Dining", Amount: "450", "Payment App": "PhonePe" },
        { Date: "2026-10-02T10:00:00.000Z", Merchant: "Uber", Category: "Travel", Amount: "250", "Payment App": "GPay" },
        { Date: "2026-10-03T10:00:00.000Z", Merchant: "Cult Fit", Category: "Gym & Fitness", Amount: "1500", "Payment App": "UPI" },
      ];

      const mapping = {
        date: "Date",
        merchant: "Merchant",
        debit: null,
        credit: null,
        amount: "Amount",
        category: "Category",
        notes: null,
        paymentApp: "Payment App",
      };

      const result = processCsvRowsToCandidates(csvRows, mapping, [], mockCategories);
      expect(result.candidates.length).toBe(3);
      expect(result.candidates[0].categoryId).toBe("food");
      expect(result.candidates[1].categoryId).toBe("travel");
      expect(result.candidates[2].categoryId).toBe("cat-gym");
    });
  });
});
