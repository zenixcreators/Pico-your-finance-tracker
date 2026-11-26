import { parseNotification, parseRefund } from "../notificationParser";
import { applyRefundToMatchingTransaction } from "../refunds";
import { processNotification, ProcessNotificationDeps } from "../processNotification";
import { Transaction } from "@/state/transactionRepository";

describe("Step 1 & Step 5: Audit Cases & Case Matrix Test Suite", () => {
  describe("Case Matrix - Row 1 to Row 8", () => {
    test("Row 1: Standard Bank Debit -> expect debit expense of 450", () => {
      const text = "A/C xx1234 debited by Rs. 450 at Zomato.";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
      expect(parsed?.merchant.toLowerCase()).toContain("zomato");
    });

    test("Row 2: Credit to Debit Card -> expect NOT a debit expense (null)", () => {
      const text = "Rs. 2,000 credited to your Debit Card A/C XX1234.";
      const parsed = parseNotification(text, "com.hdfcbank.android");
      expect(parsed).toBeNull();
    });

    test("Row 3: Cashback Received -> expect NOT a debit expense (null)", () => {
      const text = "Rs 50 cashback credited for your purchase at Amazon.";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).toBeNull();
    });

    test("Row 4: UPI Credit Transfer -> expect NOT a debit expense (null)", () => {
      const text = "Rs. 5,000 credited to your A/C via UPI transfer.";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).toBeNull();
    });

    test("Row 5: Payment Received -> expect NOT a debit expense (null)", () => {
      const text = "Payment of Rs 1,000 received from Rahul.";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).toBeNull();
    });

    test("Row 6: Salary Credit -> expect NOT a debit expense (null)", () => {
      const text = "Salary of Rs. 75,000 credited to account.";
      const parsed = parseNotification(text, "com.sbi.oa");
      expect(parsed).toBeNull();
    });

    test("Row 7: Pure Refund -> expect parseRefund to detect refund of 250 for Starbucks", () => {
      const text = "Refund of Rs 250 credited for Starbucks payment.";
      const refund = parseRefund(text, "com.icicibank.mobile");
      expect(refund).not.toBeNull();
      expect(refund?.amount).toBe(250);
      expect(refund?.merchant.toLowerCase()).toContain("starbucks");

      const existingTxs: Transaction[] = [
        {
          id: "tx-1",
          amount: 250,
          merchant: "Starbucks",
          reason: "Manual",
          categoryId: "food",
          paymentApp: "com.icicibank.mobile",
          timestamp: new Date().toISOString(),
          status: "confirmed",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      const result = applyRefundToMatchingTransaction(existingTxs, refund!);
      expect(result?.updatedTx?.refundedAmount).toBe(250);
    });

    test("Row 8: Process Notification Integration for Incoming Credit -> expect processNotification to return null", async () => {
      const mockRepo = {
        ensureMigrated: jest.fn(async () => {}),
        getAll: jest.fn(async () => []),
        upsert: jest.fn(async (tx: any) => tx),
        ingest: jest.fn(async (key: string, builder: any) => builder([])),
      };
      const mockDeps: ProcessNotificationDeps = {
        repository: mockRepo as any,
        clock: { now: () => 1700000000000, isoNow: () => "2025-02-23T12:00:00.000Z" },
        merchantMemory: { getMap: async () => ({}) },
        notifier: { postPendingNotification: jest.fn(), cancelNotification: jest.fn() },
        logger: { log: jest.fn() },
        events: { emitTransactionAdded: jest.fn() },
        ownPackageName: "com.pico.app",
        isDebug: true,
      };

      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Money Received",
        text: "Rs. 2,000 credited to your Debit Card A/C XX1234.",
        postTime: 1700000000000,
        key: "noti-row8",
      };

      const result = await processNotification(mockDeps, payload);
      expect(result).toBeNull();
    });
  });

  describe("P2P Credits & Pipeline Integration Tests", () => {
    const makeMockDeps = (): ProcessNotificationDeps => {
      let saved: Transaction[] = [];
      return {
        repository: {
          ensureMigrated: jest.fn(async () => {}),
          getAll: jest.fn(async () => saved),
          upsert: jest.fn(async (tx: any) => { saved.push(tx); return tx; }),
          ingest: jest.fn(async (key: string, builder: any) => {
            const tx = await builder(saved);
            if (tx) saved.push(tx);
            return tx;
          }),
        } as any,
        clock: { now: () => 1700000000000, isoNow: () => "2025-02-23T12:00:00.000Z" },
        merchantMemory: { getMap: async () => ({}) },
        notifier: { postPendingNotification: jest.fn(), cancelNotification: jest.fn() },
        logger: { log: jest.fn() },
        events: { emitTransactionAdded: jest.fn() },
        ownPackageName: "com.pico.app",
        isDebug: true,
      };
    };

    test("P2P Credit: 'Rahul paid you ₹500' -> returns null", () => {
      expect(parseNotification("Rahul paid you ₹500", "com.google.android.apps.nbu.paisa.user")).toBeNull();
    });

    test("P2P Credit: 'Rahul sent you ₹500' -> returns null", () => {
      expect(parseNotification("Rahul sent you ₹500", "com.phonepe.app")).toBeNull();
    });

    test("P2P Credit: 'Received ₹500 from Rahul via UPI' -> returns null", () => {
      expect(parseNotification("Received ₹500 from Rahul via UPI", "net.one97.paytm")).toBeNull();
    });

    test("P2P Credit with 'Payment of': 'Payment of Rs 1,000 has been successfully received from Rahul.' -> returns null", () => {
      expect(parseNotification("Payment of Rs 1,000 has been successfully received from Rahul.", "com.phonepe.app")).toBeNull();
    });

    test("Pipeline P2P: 'Payment of Rs 1,000 received from Rahul' -> processNotification returns null", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Payment Received",
        text: "Payment of Rs 1,000 received from Rahul",
        postTime: 1700000000000,
        key: "p-row5",
      };
      const result = await processNotification(deps, payload);
      expect(result).toBeNull();
    });

    test("User String 1: 'Payment of Rs 1,000 has been successfully received from Rahul via UPI on 12-Nov-2026.' -> processNotification returns null (REJECTED)", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Payment Received",
        text: "Payment of Rs 1,000 has been successfully received from Rahul via UPI on 12-Nov-2026.",
        postTime: 1700000000000,
        key: "u-str1",
      };
      const result = await processNotification(deps, payload);
      expect(result).toBeNull();
    });

    test("User String 2: 'Payment of Rs 250 for your order is successful.' -> processNotification returns PENDING", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Payment Alert",
        text: "Payment of Rs 250 for your order is successful.",
        postTime: 1700000000000,
        key: "u-str2",
      };
      const result = await processNotification(deps, payload);
      expect(result).not.toBeNull();
      expect(result?.status).toBe("pending");
    });

    test("User String 3: 'Txn of Rs 500 at Unknown Shop.' -> processNotification returns PENDING", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "SBI Banking",
        packageName: "com.sbi.upi",
        title: "Bank Alert",
        text: "Txn of Rs 500 at Unknown Shop.",
        postTime: 1700000000000,
        key: "u-str3",
      };
      const result = await processNotification(deps, payload);
      expect(result).not.toBeNull();
      expect(result?.status).toBe("pending");
      expect(result?.reasons).toContain("UNKNOWN_DIRECTION");
    });

    test("Pipeline Cashback: 'Rs 50 cashback for your purchase at Amazon' -> processNotification returns null", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "PhonePe",
        packageName: "com.phonepe.app",
        title: "Cashback Received",
        text: "Rs 50 cashback for your purchase at Amazon",
        postTime: 1700000000000,
        key: "p-row3",
      };
      const result = await processNotification(deps, payload);
      expect(result).toBeNull();
    });

    test("Pipeline Unknown Direction: 'Txn of Rs 500 at Unknown Shop.' -> routes to pending with UNKNOWN_DIRECTION", async () => {
      const deps = makeMockDeps();
      const payload = {
        app: "SBI Banking",
        packageName: "com.sbi.upi",
        title: "Bank Alert",
        text: "Txn of Rs 500 at Unknown Shop.",
        postTime: 1700000000000,
        key: "p-unk1",
      };
      const result = await processNotification(deps, payload);
      expect(result).not.toBeNull();
      expect(result?.status).toBe("pending");
      expect(result?.reasons).toContain("UNKNOWN_DIRECTION");
    });
  });

  describe("Balance Positions, Sentence Context & Word Boundaries", () => {
    test("Balance before amount: 'Avl bal Rs 5,000. Rs 450 debited at Zomato.' -> expect debit of 450", () => {
      const text = "Avl bal Rs 5,000. Rs 450 debited at Zomato.";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
      expect(parsed?.merchant.toLowerCase()).toContain("zomato");
    });

    test("Balance after amount: 'Rs 450 debited at Zomato. Avl bal Rs 5,000.' -> expect debit of 450", () => {
      const text = "Rs 450 debited at Zomato. Avl bal Rs 5,000.";
      const parsed = parseNotification(text, "com.hdfcbank.android");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
      expect(parsed?.merchant.toLowerCase()).toContain("zomato");
    });

    test("'items added' in debit message: 'Paid ₹300 at Swiggy. 2 items added to order.' -> expect debit of 300", () => {
      const text = "Paid ₹300 at Swiggy. 2 items added to order.";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(300);
      expect(parsed?.merchant.toLowerCase()).toContain("swiggy");
    });

    test("Crore boundary: 'Rs 5 Cr approved for home loan.' vs 'A/C XX1234 Cr by Rs 500.'", () => {
      const loanText = "Rs 5 Cr approved for home loan.";
      expect(parseNotification(loanText, "com.sbi.upi")).toBeNull();

      const crText = "A/C XX1234 Cr by Rs 500.";
      expect(parseNotification(crText, "com.sbi.upi")).toBeNull();
    });

    test("Mixed-direction message: 'Rs 500 debited from A/C XX1234. Rs 20 cashback credited.' -> expect debit of 500", () => {
      const text = "Rs 500 debited from A/C XX1234. Rs 20 cashback credited.";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(500);
    });

    test("Debit Card context: 'Debit Card XX1234 used for Rs 450 at Zomato' -> expect debit of 450", () => {
      const text = "Debit Card XX1234 used for Rs 450 at Zomato";
      const parsed = parseNotification(text, "com.hdfcbank.android");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
      expect(parsed?.merchant.toLowerCase()).toContain("zomato");
    });

    test("Spent vs Cashback: 'Spent Rs 450 on purchase at Amazon' -> expect debit of 450", () => {
      const text = "Spent Rs 450 on purchase at Amazon";
      const parsed = parseNotification(text, "com.icicibank.mobile");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
    });

    test("Spent vs Cashback: 'Rs 50 cashback for your purchase at Amazon' -> expect not a debit (null)", () => {
      const text = "Rs 50 cashback for your purchase at Amazon";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).toBeNull();
    });

    test("Cashback on payment: 'Paid Rs 500 at Swiggy. Rs 50 cashback on payment of Rs 500' -> expect payment amount is 500", () => {
      const text = "Paid Rs 500 at Swiggy. Rs 50 cashback on payment of Rs 500";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(500);
    });

    test("Standalone cashback word order: 'Rs 50 cashback credited' vs 'cashback of Rs 50 credited' -> expect null for both", () => {
      const text1 = "Rs 50 cashback credited to your account";
      const text2 = "Cashback of Rs 50 credited to your account";
      expect(parseNotification(text1, "com.phonepe.app")).toBeNull();
      expect(parseNotification(text2, "com.phonepe.app")).toBeNull();
    });
  });

  describe("Edge Cases: Doctor Title & Merchant Reward Names", () => {
    test("Doctor title: 'Paid Rs 500 to Dr. Sharma' -> expect debit of 500 to Dr. Sharma", () => {
      const text = "Paid Rs 500 to Dr. Sharma";
      const parsed = parseNotification(text, "com.phonepe.app");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(500);
      expect(parsed?.merchant).toBe("Dr. Sharma");
    });

    test("Merchant name with Reward: 'Paid Rs 500 at Reward360' -> expect debit of 500 to Reward360", () => {
      const text = "Paid Rs 500 at Reward360";
      const parsed = parseNotification(text, "com.hdfcbank.android");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(500);
      expect(parsed?.merchant).toBe("Reward360");
    });
  });

  describe("Format Variants (Cr/Dr, Rs./INR/₹, Commas)", () => {
    test("Dr abbreviation: 'A/C XX1234 Dr by Rs 450 at Zomato' -> expect debit of 450", () => {
      const text = "A/C XX1234 Dr by Rs 450 at Zomato";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).not.toBeNull();
      expect(parsed?.amount).toBe(450);
    });

    test("Cr abbreviation: 'A/C XX1234 Cr by Rs 500' -> expect not a debit (null)", () => {
      const text = "A/C XX1234 Cr by Rs 500";
      const parsed = parseNotification(text, "com.sbi.upi");
      expect(parsed).toBeNull();
    });

    test("Currency symbols and formatting: INR, Rs., ₹, and commas", () => {
      const textInr = "INR 1,45,000.00 debited from A/C 1234 at TATA Motors";
      const parsedInr = parseNotification(textInr, "com.axis.mobile");
      expect(parsedInr).not.toBeNull();
      expect(parsedInr?.amount).toBe(145000);

      const textRs = "Rs. 2,500.50 debited at Reliance Fresh";
      const parsedRs = parseNotification(textRs, "com.kotak.mbanking");
      expect(parsedRs).not.toBeNull();
      expect(parsedRs?.amount).toBe(2500.5);

      const textRupee = "₹899 debited at Flipkart";
      const parsedRupee = parseNotification(textRupee, "org.slicepay");
      expect(parsedRupee).not.toBeNull();
      expect(parsedRupee?.amount).toBe(899);
    });
  });
});
