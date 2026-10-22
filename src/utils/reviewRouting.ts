export const CONFIDENCE_THRESHOLD = 0.8;

export type RoutingInput = {
  amount: number;
  merchant: string;
  categoryId: string;
  confidence: number;
  amountAmbiguous?: boolean;
  isPossibleDuplicate?: boolean;
  merchantConfidence?: "high" | "medium" | "low";
  isTrustedMerchant?: boolean;
};

export type RoutingResult = {
  status: "confirmed" | "pending";
  reasons: string[];
};

export function routeTransaction(input: RoutingInput): RoutingResult {
  const hardReasons: string[] = [];
  const softReasons: string[] = [];

  // Hard reason 1: Confidence below constant threshold
  if (input.confidence < CONFIDENCE_THRESHOLD) {
    hardReasons.push("CONFIDENCE_TOO_LOW");
  }

  // Hard reason 2: Ambiguous amount
  if (input.amountAmbiguous) {
    hardReasons.push("AMOUNT_AMBIGUOUS");
  }

  // Hard reason 3: Possible duplicate
  if (input.isPossibleDuplicate) {
    hardReasons.push("POSSIBLE_DUPLICATE");
  }

  // Soft reason 1: Generic merchant name / low confidence merchant
  if (input.merchantConfidence === "low" || input.merchant.toLowerCase().includes("unknown")) {
    softReasons.push("GENERIC_MERCHANT");
  }

  // Soft reason 2: Uncategorized category
  if (!input.categoryId || input.categoryId === "uncategorized") {
    softReasons.push("UNKNOWN_CATEGORY");
  }

  // Trusted merchant memory hit clears soft reasons
  if (input.isTrustedMerchant && hardReasons.length === 0) {
    return {
      status: "confirmed",
      reasons: [],
    };
  }

  const allReasons = [...hardReasons, ...softReasons];

  if (allReasons.length > 0) {
    return {
      status: "pending",
      reasons: allReasons,
    };
  }

  return {
    status: "confirmed",
    reasons: [],
  };
}
