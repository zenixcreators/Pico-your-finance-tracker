import { routeTransaction } from "../reviewRouting";

describe("Phase 1: Real Review Routing Engine", () => {
  test("0.9 confidence, uncategorized merchant, clear amount -> pending", () => {
    const res = routeTransaction({
      amount: 450,
      merchant: "Unknown Store",
      categoryId: "uncategorized",
      confidence: 0.9,
      amountAmbiguous: false,
      isPossibleDuplicate: false,
      merchantConfidence: "low",
      isTrustedMerchant: false,
    });

    expect(res.status).toBe("pending");
  });

  test("0.7 confidence -> pending with CONFIDENCE_TOO_LOW reason", () => {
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

  test("ambiguous amount -> pending with AMOUNT_AMBIGUOUS reason", () => {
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

  test("possible duplicate -> pending with POSSIBLE_DUPLICATE reason", () => {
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

  test("CLEAN PARSE: high confidence, non-generic merchant, non-ambiguous -> pending with no warning reasons", () => {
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

    expect(res.status).toBe("pending");
    expect(res.reasons).toHaveLength(0);
  });
});
