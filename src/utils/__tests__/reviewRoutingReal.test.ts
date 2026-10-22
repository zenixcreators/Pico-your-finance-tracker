import { routeTransaction } from "../reviewRouting";

describe("Phase 1: Real Review Routing Engine", () => {
  test("HARD REASON: confidence < 0.8 forces pending with CONFIDENCE_TOO_LOW", () => {
    const res = routeTransaction({
      amount: 450,
      merchant: "Zomato",
      categoryId: "food",
      confidence: 0.7, // Below 0.8 constant
      amountAmbiguous: false,
      isPossibleDuplicate: false,
      merchantConfidence: "high",
    });

    expect(res.status).toBe("pending");
    expect(res.reasons).toContain("CONFIDENCE_TOO_LOW");
  });

  test("HARD REASON: amountAmbiguous forces pending with AMOUNT_AMBIGUOUS", () => {
    const res = routeTransaction({
      amount: 450,
      merchant: "Swiggy",
      categoryId: "food",
      confidence: 0.95,
      amountAmbiguous: true,
      isPossibleDuplicate: false,
      merchantConfidence: "high",
    });

    expect(res.status).toBe("pending");
    expect(res.reasons).toContain("AMOUNT_AMBIGUOUS");
  });

  test("HARD REASON: isPossibleDuplicate forces pending with POSSIBLE_DUPLICATE", () => {
    const res = routeTransaction({
      amount: 450,
      merchant: "Swiggy",
      categoryId: "food",
      confidence: 0.95,
      amountAmbiguous: false,
      isPossibleDuplicate: true,
      merchantConfidence: "high",
    });

    expect(res.status).toBe("pending");
    expect(res.reasons).toContain("POSSIBLE_DUPLICATE");
  });

  test("SOFT REASON: generic merchant or unknown category creates pending UNLESS trusted memory hit", () => {
    // Unknown category without trusted memory
    const res1 = routeTransaction({
      amount: 450,
      merchant: "Unknown Store",
      categoryId: "uncategorized",
      confidence: 0.9,
      amountAmbiguous: false,
      isPossibleDuplicate: false,
      merchantConfidence: "low",
      isTrustedMerchant: false,
    });

    expect(res1.status).toBe("pending");
    expect(res1.reasons).toContain("GENERIC_MERCHANT");
    expect(res1.reasons).toContain("UNKNOWN_CATEGORY");

    // Cleared by trusted merchant memory hit
    const res2 = routeTransaction({
      amount: 450,
      merchant: "Unknown Store",
      categoryId: "food",
      confidence: 0.9,
      amountAmbiguous: false,
      isPossibleDuplicate: false,
      merchantConfidence: "low",
      isTrustedMerchant: true, // Trusted memory hit
    });

    expect(res2.status).toBe("confirmed");
    expect(res2.reasons).toHaveLength(0);
  });

  test("CLEAN PARSE: high confidence, non-generic merchant, non-ambiguous -> confirmed", () => {
    const res = routeTransaction({
      amount: 450,
      merchant: "Starbucks",
      categoryId: "food",
      confidence: 0.95,
      amountAmbiguous: false,
      isPossibleDuplicate: false,
      merchantConfidence: "high",
      isTrustedMerchant: false,
    });

    expect(res.status).toBe("confirmed");
    expect(res.reasons).toHaveLength(0);
  });
});
