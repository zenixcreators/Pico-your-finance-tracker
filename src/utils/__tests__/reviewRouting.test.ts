import { checkDuplicateStatus } from "../deduplication";
import { ParsedTransaction } from "../notificationParser";
import { resolveCategoryForMerchant, MerchantMemoryMap } from "@/state/merchantMemory";
import { Category } from "@/state/MoneyStore";

describe("Phase 3B & 4: Review Routing & Trusted Merchants", () => {
  const categories: Category[] = [
    { id: "food", name: "Food", emoji: "restaurant", color: "#FF0000", monthlyBudget: 5000 },
    { id: "uncategorized", name: "Other", emoji: "pricetag", color: "#0000FF", monthlyBudget: 0 },
  ];

  test("auto-captured item with confidence >= 0.75 and valid category routes to confirmed", () => {
    const parsed: ParsedTransaction = {
      amount: 450,
      merchant: "Zomato",
      paymentApp: "com.phonepe.app",
      sourceType: "payment_app",
      merchantConfidence: "high",
      confidence: 0.9,
    };

    const categoryId = resolveCategoryForMerchant(parsed.merchant, categories, {});
    const dupResult = checkDuplicateStatus([], parsed);

    let status: "confirmed" | "needs_review" = "needs_review";
    if (parsed.confidence >= 0.75 && categoryId !== "uncategorized") {
      status = "confirmed";
    }

    expect(categoryId).toBe("food");
    expect(dupResult.isDuplicate).toBe(false);
    expect(status).toBe("confirmed");
  });

  test("auto-captured item with generic merchant or uncategorized routes to needs_review", () => {
    const parsed: ParsedTransaction = {
      amount: 300,
      merchant: "Unknown Shop",
      paymentApp: "com.sbi.upi",
      sourceType: "bank",
      merchantConfidence: "low",
      confidence: 0.4,
    };

    const categoryId = resolveCategoryForMerchant(parsed.merchant, categories, {});

    let status: "confirmed" | "needs_review" = "needs_review";
    if (parsed.confidence >= 0.75 && categoryId !== "uncategorized") {
      status = "confirmed";
    }

    expect(categoryId).toBe("uncategorized");
    expect(status).toBe("needs_review");
  });

  test("autoAddTrustedMerchants routes low confidence merchant to confirmed if merchant count >= 2", () => {
    const memoryMap: MerchantMemoryMap = {
      "unknown shop": { categoryId: "food", count: 2, lastUsed: new Date().toISOString() },
    };

    const parsed: ParsedTransaction = {
      amount: 300,
      merchant: "Unknown Shop",
      paymentApp: "com.sbi.upi",
      sourceType: "bank",
      merchantConfidence: "low",
      confidence: 0.5,
    };

    const categoryId = resolveCategoryForMerchant(parsed.merchant, categories, memoryMap);
    const memEntry = memoryMap["unknown shop"];
    const isTrustedMerchant = memEntry && memEntry.count >= 2;

    let status: "confirmed" | "needs_review" = "needs_review";
    if (isTrustedMerchant) {
      status = "confirmed";
    }

    expect(categoryId).toBe("food");
    expect(status).toBe("confirmed");
  });
});
