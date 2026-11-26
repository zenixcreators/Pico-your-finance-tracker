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
  directionUnknown?: boolean;
};

export type RoutingResult = {
  status: "pending";
  reasons: string[];
};

export function routeTransaction(input: RoutingInput): RoutingResult {
  const reasons: string[] = [];

  if (input.directionUnknown) {
    reasons.push("UNKNOWN_DIRECTION");
  }

  if (input.confidence < CONFIDENCE_THRESHOLD) {
    reasons.push("CONFIDENCE_TOO_LOW");
  }

  if (input.amountAmbiguous) {
    reasons.push("AMOUNT_AMBIGUOUS");
  }

  if (input.isPossibleDuplicate) {
    reasons.push("POSSIBLE_DUPLICATE");
  }

  return {
    status: "pending",
    reasons,
  };
}
