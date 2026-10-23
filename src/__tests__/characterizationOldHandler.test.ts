import { parseNotification, parseRefund } from "@/utils/notificationParser";
import { checkDuplicateStatus, computeRawHash } from "@/utils/deduplication";

describe("Phase 0: Characterization of Notification Capture Fields", () => {
  test("Characterization 1: HDFC Bank Debit Notification fields", () => {
    const text = "Txn of Rs 450.00 debited at Zomato via HDFC Bank A/c xx1234 on 23-Feb-25";
    const appName = "HDFC Bank";

    const parsed = parseNotification(text, appName);
    expect(parsed).not.toBeNull();
    if (!parsed) return;

    const rawHash = computeRawHash(text);
    const dupResult = checkDuplicateStatus([], { ...parsed, rawHash });

    expect(parsed.amount).toBe(450);
    expect(parsed.merchant).toBe("Zomato");
    expect(parsed.confidence).toBeGreaterThanOrEqual(0.8);
    expect(dupResult.mergedMerchant || parsed.merchant).toBe("Zomato");
  });

  test("Characterization 2: PhonePe UPI Debit fields", () => {
    const text = "Paid Rs 1,200 to Swiggy via PhonePe UPI Ref 987654321012";
    const appName = "PhonePe";

    const parsed = parseNotification(text, appName);
    expect(parsed).not.toBeNull();
    if (!parsed) return;

    expect(parsed.amount).toBe(1200);
    expect(parsed.merchant).toBe("Swiggy");
    expect(parsed.paymentApp).toBe("PhonePe");
  });

  test("Characterization 3: Refund Parse fields", () => {
    const text = "Refund of Rs 250 credited for Starbucks payment";
    const appName = "ICICI Bank";

    const refund = parseRefund(text, appName);
    expect(refund).not.toBeNull();
    if (!refund) return;

    expect(refund.amount).toBe(250);
    expect(refund.merchant).toBe("Bank Debit");
  });
});
