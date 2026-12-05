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

export function formatReasonLabel(reason: string): string {
  switch (reason) {
    case "CONFIDENCE_TOO_LOW":
      return "Needs your confirmation";
    case "UNKNOWN_DIRECTION":
      return "Verify payment direction";
    case "AMOUNT_AMBIGUOUS":
      return "Multiple amounts detected";
    case "POSSIBLE_DUPLICATE":
      return "Possible duplicate";
    case "GENERIC_MERCHANT":
      return "Merchant unverified";
    case "DATE_MISSING":
      return "Date unverified";
    case "MISSING_EXACT_DAY":
      return "Exact day unverified";
    case "AMBIGUOUS_REFUND_MATCH":
      return "Refund match unverified";
    default:
      return reason.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
