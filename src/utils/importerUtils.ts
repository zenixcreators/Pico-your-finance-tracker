import { Transaction } from "@/state/transactionRepository";

export type ColumnMapping = {
  date: string | null;
  merchant: string | null;
  amount: string | null;
  debit: string | null;
  credit: string | null;
  category: string | null;
  notes: string | null;
  paymentApp: string | null;
};

export type UnifiedImportCandidate = {
  id: string;
  merchant: string;
  amount: number;
  timestamp: string; // ISO Date String of exact transaction date
  categoryId: string;
  paymentApp: string;
  sourceType: "CSV" | "Text" | "Image Scan" | "Manual";
  debitOrExpense: boolean;
  originalText?: string;
  referenceId?: string;
  confidence: number;
  reasons: string[];
  detectedMonth: string; // YYYY-MM
  dateSource: "receipt" | "ocr" | "sms" | "csv" | "user";
  dateConfidence: "high" | "medium" | "low";
  amountSource?: string;
  duplicateStatus: "exact_duplicate" | "possible_duplicate" | "not_duplicate";
  possibleDuplicateOf?: string;
  importSessionId?: string;
  status: "pending" | "confirmed" | "needs_review";
};

export type SkippedImportItem = {
  rawText: string;
  reason: string;
};

export type ParsedSmsResult = {
  date: string;
  merchant: string;
  amount: number;
  isCredit: boolean;
  isDateMissing: boolean;
  rawText: string;
  reason?: string;
  referenceId?: string;
};

export type ParseImportResult = {
  candidates: UnifiedImportCandidate[];
  skipped: SkippedImportItem[];
  detectedMonthRange: string;
};

const MONTH_MAP: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  january: 0, february: 1, march: 2, april: 3, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
};

const MONTH_NAMES_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatMonthYearLabel(yearMonthStr: string): string {
  if (!yearMonthStr || !yearMonthStr.includes("-")) return "Unknown Period";
  const [yStr, mStr] = yearMonthStr.split("-");
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10) - 1;
  if (isNaN(y) || isNaN(m) || m < 0 || m > 11) return yearMonthStr;
  return `${MONTH_NAMES_SHORT[m]} ${y}`;
}

export function matchCategoryDynamic(
  categoryStr: string,
  availableCategories: Array<{ id: string; name: string; emoji?: string }> = []
): string {
  if (!categoryStr) return "uncategorized";

  const rawLower = categoryStr.toLowerCase().trim();
  const cleanCategory = categoryStr
    .replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "")
    .replace(/[^a-zA-Z0-9&\s]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();

  if (!cleanCategory && !rawLower) return "uncategorized";

  // 1. Direct match against user's active categories (IDs, names, or clean names)
  for (const cat of availableCategories) {
    const catIdLower = cat.id.toLowerCase().trim();
    const catNameLower = cat.name.toLowerCase().trim();
    const catCleanName = cat.name.replace(/[^a-zA-Z0-9&\s]/g, " ").replace(/\s+/g, " ").toLowerCase().trim();

    if (
      rawLower === catIdLower ||
      cleanCategory === catIdLower ||
      rawLower === catNameLower ||
      cleanCategory === catCleanName ||
      (catCleanName.length >= 3 && cleanCategory.includes(catCleanName)) ||
      (cleanCategory.length >= 3 && catCleanName.includes(cleanCategory))
    ) {
      return cat.id;
    }
  }

  // 2. Dynamic Keyword Synonym Matcher for Standard Categories
  if (
    cleanCategory.includes("bill") ||
    cleanCategory.includes("utility") ||
    cleanCategory.includes("utilities") ||
    cleanCategory.includes("electric") ||
    cleanCategory.includes("recharge") ||
    cleanCategory.includes("emi") ||
    cleanCategory.includes("rent") ||
    cleanCategory.includes("broadband") ||
    cleanCategory.includes("wifi") ||
    cleanCategory.includes("subscription") ||
    cleanCategory.includes("insurance") ||
    cleanCategory.includes("water") ||
    cleanCategory.includes("gas") ||
    cleanCategory.includes("tax") ||
    cleanCategory.includes("loan")
  ) {
    return "bills";
  }

  if (
    cleanCategory.includes("groc") ||
    cleanCategory.includes("supermarket") ||
    cleanCategory.includes("mart") ||
    cleanCategory.includes("blinkit") ||
    cleanCategory.includes("zepto") ||
    cleanCategory.includes("bigbasket") ||
    cleanCategory.includes("vegetable") ||
    cleanCategory.includes("fruit") ||
    cleanCategory.includes("milk") ||
    cleanCategory.includes("dairy") ||
    cleanCategory.includes("provision")
  ) {
    return "grocery";
  }

  if (
    cleanCategory.includes("food") ||
    cleanCategory.includes("dining") ||
    cleanCategory.includes("restaurant") ||
    cleanCategory.includes("eating") ||
    cleanCategory.includes("cafe") ||
    cleanCategory.includes("bakery") ||
    cleanCategory.includes("coffee") ||
    cleanCategory.includes("tea") ||
    cleanCategory.includes("zomato") ||
    cleanCategory.includes("swiggy") ||
    cleanCategory.includes("meal") ||
    cleanCategory.includes("snack") ||
    cleanCategory.includes("tiffen")
  ) {
    return "food";
  }

  if (
    cleanCategory.includes("shop") ||
    cleanCategory.includes("cloth") ||
    cleanCategory.includes("apparel") ||
    cleanCategory.includes("fashion") ||
    cleanCategory.includes("flipkart") ||
    cleanCategory.includes("amazon") ||
    cleanCategory.includes("myntra") ||
    cleanCategory.includes("trends") ||
    cleanCategory.includes("footwear") ||
    cleanCategory.includes("store") ||
    cleanCategory.includes("mall")
  ) {
    return "shopping";
  }

  if (
    cleanCategory.includes("trav") ||
    cleanCategory.includes("transport") ||
    cleanCategory.includes("commute") ||
    cleanCategory.includes("fuel") ||
    cleanCategory.includes("petrol") ||
    cleanCategory.includes("diesel") ||
    cleanCategory.includes("uber") ||
    cleanCategory.includes("ola") ||
    cleanCategory.includes("rapido") ||
    cleanCategory.includes("cab") ||
    cleanCategory.includes("taxi") ||
    cleanCategory.includes("ride") ||
    cleanCategory.includes("bus") ||
    cleanCategory.includes("flight") ||
    cleanCategory.includes("train") ||
    cleanCategory.includes("ticket") ||
    cleanCategory.includes("toll") ||
    cleanCategory.includes("auto")
  ) {
    return "travel";
  }

  if (
    cleanCategory.includes("heal") ||
    cleanCategory.includes("med") ||
    cleanCategory.includes("pharmacy") ||
    cleanCategory.includes("apollo") ||
    cleanCategory.includes("doctor") ||
    cleanCategory.includes("hospital") ||
    cleanCategory.includes("clinic") ||
    cleanCategory.includes("lab") ||
    cleanCategory.includes("diagnostic")
  ) {
    return "health";
  }

  if (
    cleanCategory.includes("fun") ||
    cleanCategory.includes("game") ||
    cleanCategory.includes("movie") ||
    cleanCategory.includes("cinema") ||
    cleanCategory.includes("entertainment") ||
    cleanCategory.includes("netflix") ||
    cleanCategory.includes("hotstar") ||
    cleanCategory.includes("spotify") ||
    cleanCategory.includes("party") ||
    cleanCategory.includes("event")
  ) {
    return "fun";
  }

  return "uncategorized";
}

export function matchCategoryFromExport(
  categoryStr: string,
  availableCategories: Array<{ id: string; name: string; emoji?: string }> = []
): string {
  return matchCategoryDynamic(categoryStr, availableCategories);
}

export function parseDateInfo(raw: string, defaultSource: "receipt" | "ocr" | "sms" | "csv" | "user" = "receipt"): {
  timestamp: string;
  detectedMonth: string;
  dateConfidence: "high" | "medium" | "low";
  dateSource: "receipt" | "ocr" | "sms" | "csv" | "user";
  isDateMissing: boolean;
  isDayMissing: boolean;
} {
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    const now = new Date();
    const nowIso = now.toISOString();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return {
      timestamp: nowIso,
      detectedMonth: month,
      dateConfidence: "low",
      dateSource: defaultSource,
      isDateMissing: true,
      isDayMissing: false,
    };
  }

  // 1. Direct ISO Date string match (e.g. 2026-09-27T15:32:16.676Z or 2026-09-27 15:32:16)
  const isoMatch = trimmed.match(/\b(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\b/);
  if (isoMatch) {
    const parsedDirect = new Date(isoMatch[1]);
    if (!isNaN(parsedDirect.getTime())) {
      const y = parsedDirect.getFullYear();
      const m = parsedDirect.getMonth();
      const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
      return {
        timestamp: parsedDirect.toISOString(),
        detectedMonth: mStr,
        dateConfidence: "high",
        dateSource: defaultSource,
        isDateMissing: false,
        isDayMissing: false,
      };
    }
  }

  // Check DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-Mon-YYYY
  const datePatterns = [
    /\b(\d{4}[-/\.]\d{1,2}[-/\.]\d{1,2})\b/i,
    /\b(\d{1,2}[-/\.\s]+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[A-Za-z]{3,9}|\d{1,2})(?:[-/\.\s]+\d{2,4})?)\b/i,
    /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[A-Za-z]{3,9})[-/\.\s]+\d{1,2}(?:[-/\.\s]+\d{2,4})?)\b/i,
    /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[A-Za-z]{3,9})\s+\d{4})\b/i,
  ];

  for (const pat of datePatterns) {
    const match = trimmed.match(pat);
    if (match) {
      const dateStr = match[1].trim();
      const parts = dateStr.split(/[-/\.\s]+/);

      if (parts.length === 3) {
        if (parts[0].length === 4) {
          // YYYY-MM-DD
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          const parsed = new Date(Date.UTC(y, m, d, 12, 0, 0));
          if (!isNaN(parsed.getTime())) {
            const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
            return {
              timestamp: parsed.toISOString(),
              detectedMonth: mStr,
              dateConfidence: "high",
              dateSource: defaultSource,
              isDateMissing: false,
              isDayMissing: false,
            };
          }
        } else {
          // DD-MM-YYYY or DD-Mon-YYYY
          const d = parseInt(parts[0], 10);
          let m = parseInt(parts[1], 10) - 1;
          if (isNaN(m)) {
            const mName = parts[1].toLowerCase();
            if (MONTH_MAP[mName] !== undefined) m = MONTH_MAP[mName];
          }
          let y = parseInt(parts[2], 10);
          if (y < 100) y += 2000;
          if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
            const parsed = new Date(Date.UTC(y, m, d, 12, 0, 0));
            if (!isNaN(parsed.getTime())) {
              const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
              return {
                timestamp: parsed.toISOString(),
                detectedMonth: mStr,
                dateConfidence: "high",
                dateSource: defaultSource,
                isDateMissing: false,
                isDayMissing: false,
              };
            }
          }
        }
      } else if (parts.length === 2) {
        let d = parseInt(parts[0], 10);
        let m = parseInt(parts[1], 10) - 1;
        let y = new Date().getFullYear();

        if (isNaN(d)) {
          // "Aug 2026" or "Oct 20"
          const mName = parts[0].toLowerCase();
          if (MONTH_MAP[mName] !== undefined) m = MONTH_MAP[mName];
          const val2 = parseInt(parts[1], 10);
          if (val2 > 31) {
            // "Aug 2026" -> Month + Year only!
            y = val2;
            d = 1; // Fallback day 1
            const parsed = new Date(y, m, d);
            if (!isNaN(parsed.getTime())) {
              const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
              return {
                timestamp: parsed.toISOString(),
                detectedMonth: mStr,
                dateConfidence: "medium",
                dateSource: defaultSource,
                isDateMissing: false,
                isDayMissing: true,
              };
            }
          } else {
            d = val2;
          }
        } else {
          const mName = parts[1].toLowerCase();
          if (MONTH_MAP[mName] !== undefined) m = MONTH_MAP[mName];
        }

        if (!isNaN(d) && !isNaN(m)) {
          const parsed = new Date(y, m, d);
          if (!isNaN(parsed.getTime())) {
            const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
            return {
              timestamp: parsed.toISOString(),
              detectedMonth: mStr,
              dateConfidence: "high",
              dateSource: defaultSource,
              isDateMissing: false,
              isDayMissing: false,
            };
          }
        }
      }
    }
  }

  // Fallback if parsing failed
  const parsedDirect = new Date(trimmed);
  if (!isNaN(parsedDirect.getTime())) {
    const y = parsedDirect.getFullYear();
    const m = parsedDirect.getMonth();
    const mStr = `${y}-${String(m + 1).padStart(2, "0")}`;
    return {
      timestamp: parsedDirect.toISOString(),
      detectedMonth: mStr,
      dateConfidence: "high",
      dateSource: defaultSource,
      isDateMissing: false,
      isDayMissing: false,
    };
  }

  const fallbackDate = new Date();
  const fallbackMonth = `${fallbackDate.getFullYear()}-${String(fallbackDate.getMonth() + 1).padStart(2, "0")}`;
  return {
    timestamp: fallbackDate.toISOString(),
    detectedMonth: fallbackMonth,
    dateConfidence: "low",
    dateSource: defaultSource,
    isDateMissing: true,
    isDayMissing: false,
  };
}

export const parseAmount = (raw: string): number => {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.abs(num);
};

export const parseDate = (raw: string): string => {
  return parseDateInfo(raw).timestamp;
};

export const isDuplicate = (existing: Transaction[], candidate: Partial<Transaction>): boolean => {
  if (!candidate.amount || !candidate.timestamp) return false;
  return existing.some((tx) => {
    if (Number(tx.amount) !== Number(candidate.amount)) return false;
    const dateA = new Date(tx.timestamp).toDateString();
    const dateB = new Date(candidate.timestamp!).toDateString();
    if (dateA !== dateB) return false;
    const merchA = (tx.merchant || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const merchB = (candidate.merchant || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return merchA === merchB || merchA.includes(merchB) || merchB.includes(merchA) || !merchA || !merchB;
  });
};

export function detectDebitAmount(text: string): { amount: number | null; confidence: "high" | "medium" | "low"; source?: string } {
  if (!text) return { amount: null, confidence: "low" };

  // If text contains balance declaration without explicit debit verb, ignore
  if (/\b(?:balance|bal|avl\s*bal|available\s*balance)\b/i.test(text) && !/\b(?:debited|spent|paid|sent|total\s+paid|amount\s+paid|withdrawn|dr)\b/i.test(text)) {
    return { amount: null, confidence: "low", source: "Balance text ignored" };
  }

  // 1. Strip Balances, Order IDs, UTRs, Tax summaries
  const cleanText = text.replace(/(?:avl\s*bal|available\s*balance|opening\s*bal|closing\s*bal|bal|balance|credit\s*limit|limit|tax|gstin|subtotal)\b[\s\S]*?(?:Rs\.?|INR|₹|\$)?\s*[\d,]+(?:\.\d{1,2})?/gi, "");

  // 2. Explicit Debit / Total Paid Anchors
  const totalAnchors = [
    /(?:total\s+paid|amount\s+paid|grand\s+total|net\s+payable|debited|spent|paid|sent|transfer|withdrawn)\s*[:.-]?\s*(?:Rs\.?|INR|₹|\$)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:Rs\.?|INR|₹|\$)\s*([\d,]+(?:\.\d{1,2})?)\s*(?:debited|spent|paid|sent|total)/i,
  ];

  for (const anchor of totalAnchors) {
    const match = cleanText.match(anchor);
    if (match?.[1]) {
      const val = parseFloat(match[1].replace(/,/g, ""));
      if (!isNaN(val) && val > 0) {
        return { amount: val, confidence: "high", source: "Explicit debit label" };
      }
    }
  }

  // 3. Currency symbol extraction
  const currencyMatch = cleanText.match(/(?:Rs\.?|INR|₹|\$)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (currencyMatch?.[1]) {
    const val = parseFloat(currencyMatch[1].replace(/,/g, ""));
    if (!isNaN(val) && val > 0) {
      return { amount: val, confidence: "medium", source: "Currency symbol match" };
    }
  }

  // 4. Plain Decimal Number Match (excluding year numbers 2020-2030)
  const numberMatches = Array.from(cleanText.matchAll(/\b([\d,]+\.\d{1,2})\b/g));
  for (const nm of numberMatches) {
    const val = parseFloat(nm[1].replace(/,/g, ""));
    if (!isNaN(val) && val > 0 && val < 1000000) {
      return { amount: val, confidence: "medium", source: "Decimal amount match" };
    }
  }

  return { amount: null, confidence: "low" };
}

export function detectReferenceId(text: string): string | undefined {
  if (!text) return undefined;
  const refMatch = text.match(/\b(?:upi\s*ref|rrn|utr|ref\s*no|txn\s*id|transaction\s*id)\s*[:.-]?\s*([a-zA-Z0-9]{8,22})\b/i);
  if (refMatch?.[1]) return refMatch[1];

  const standaloneRef = text.match(/\b\d{12}\b/);
  if (standaloneRef) return standaloneRef[0];

  return undefined;
}

const MERCHANT_PREDICTIONS: Record<string, string> = {
  "amazon": "shopping",
  "flipkart": "shopping",
  "myntra": "shopping",
  "meesho": "shopping",
  "uber": "travel",
  "ola": "travel",
  "rapido": "travel",
  "petrol": "travel",
  "shell": "travel",
  "zomato": "food",
  "swiggy": "food",
  "starbucks": "food",
  "mcdonald": "food",
  "kfc": "food",
  "burger": "food",
  "pizza": "food",
  "coffee": "food",
  "bigbasket": "grocery",
  "blinkit": "grocery",
  "zepto": "grocery",
  "dmart": "grocery",
  "apollo": "health",
  "pharmacy": "health",
  "netflix": "fun",
  "spotify": "fun",
  "jio": "bills",
  "airtel": "bills",
  "bescom": "bills",
};

export const predictCategory = (merchant: string): string => {
  const lower = String(merchant || "").toLowerCase().trim();

  if (lower.includes("rapido") || lower.includes("uber") || lower.includes("ola")) return "travel";
  if (lower.includes("food") || lower.includes("drink") || lower.includes("restaurant") || lower.includes("coffee") || lower.includes("tea") || lower.includes("zomato") || lower.includes("swiggy")) return "food";
  if (lower.includes("t-shirt") || lower.includes("shirt") || lower.includes("pillow") || lower.includes("cloth") || lower.includes("amazon") || lower.includes("flipkart") || lower.includes("myntra")) return "shopping";
  if (lower.includes("emi") || lower.includes("loan") || lower.includes("rent") || lower.includes("maintenance")) return "bills";
  if (lower.includes("grocery") || lower.includes("milk") || lower.includes("blinkit") || lower.includes("zepto") || lower.includes("bigbasket")) return "grocery";
  if (lower.includes("health") || lower.includes("pharmacy") || lower.includes("apollo") || lower.includes("doctor")) return "health";

  for (const [key, categoryId] of Object.entries(MERCHANT_PREDICTIONS)) {
    if (lower.includes(key)) return categoryId;
  }

  return "uncategorized";
};

export function classifyDuplicateStatus(
  candidate: { merchant: string; amount: number; timestamp: string; referenceId?: string },
  existingTransactions: Transaction[]
): { duplicateStatus: "exact_duplicate" | "possible_duplicate" | "not_duplicate"; existingId?: string } {
  const candRef = candidate.referenceId?.toLowerCase().trim();
  const candMerchantNorm = candidate.merchant.toLowerCase().replace(/[^a-z0-9]/g, "").trim();
  const candTime = new Date(candidate.timestamp).getTime();

  for (const existing of existingTransactions) {
    if (existing.status === "discarded") continue;

    // 1. Reference ID match (exact duplicate)
    if (candRef && existing.utr && existing.utr.toLowerCase().trim() === candRef) {
      return { duplicateStatus: "exact_duplicate", existingId: existing.id };
    }

    const exAmount = Number(existing.amount);
    if (exAmount !== candidate.amount) continue;

    const exTime = new Date(existing.timestamp).getTime();
    const timeDiffMs = Math.abs(candTime - exTime);
    const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

    if (timeDiffMs <= TWO_DAYS_MS) {
      const exMerchantNorm = existing.merchant.toLowerCase().replace(/[^a-z0-9]/g, "").trim();

      if (exMerchantNorm === candMerchantNorm) {
        return { duplicateStatus: "exact_duplicate", existingId: existing.id };
      }

      if (exMerchantNorm.includes(candMerchantNorm) || candMerchantNorm.includes(exMerchantNorm) || !exMerchantNorm || !candMerchantNorm) {
        return { duplicateStatus: "possible_duplicate", existingId: existing.id };
      }
    }
  }

  return { duplicateStatus: "not_duplicate" };
}

export function isBinaryData(text: string): boolean {
  if (!text) return false;
  return /[\x00-\x08\x0E-\x1F]|\x89PNG|JFIF/i.test(text);
}

export function parseSmsLine(line: string): {
  date: string;
  merchant: string;
  amount: number;
  isCredit: boolean;
  isDateMissing: boolean;
  rawText: string;
  referenceId?: string;
} | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Ignore credits, salary, deposits, refunds, balance rows
  const isCredit =
    (/\b(?:credited|crdtd|credted|received|recived|recieved|recvd|rcvd|recd|salary|refund|deposited|deposit|cr|cashback)\b/i.test(trimmed) ||
     /\bin\s+your\s+[a-z0-9\s]*?(?:bank|account|a\/c|ac|card)\b/i.test(trimmed)) &&
    !/\b(?:debited|spent|paid|sent|dr|withdrawal|deducted|charged)\b/i.test(trimmed);

  if (isCredit) {
    return {
      date: new Date().toISOString(),
      merchant: "Income",
      amount: 0,
      isCredit: true,
      isDateMissing: true,
      rawText: trimmed,
    };
  }

  const dateInfo = parseDateInfo(trimmed, "sms");
  const amountInfo = detectDebitAmount(trimmed);
  const referenceId = detectReferenceId(trimmed);

  if (!amountInfo.amount) {
    return {
      date: dateInfo.timestamp,
      merchant: "Payment",
      amount: 0,
      isCredit: false,
      isDateMissing: dateInfo.isDateMissing,
      rawText: trimmed,
      referenceId,
    };
  }

  // Merchant extraction
  let merchant = "";
  const beforeAmountMatch = trimmed.match(/^([A-Za-z\s&'-]+?)\s+(?:Rs\.?|INR|₹|\$)?\s*[\d,]+(?:\.\d+)?(?:\s+|$)/i);
  if (beforeAmountMatch && beforeAmountMatch[1].trim().length >= 2) {
    const cand = beforeAmountMatch[1].trim();
    if (!/^(?:UPI|payment|paid|your|card|bank|debited|for)$/i.test(cand)) {
      merchant = cand;
    }
  }

  if (!merchant) {
    const merchantPatterns = [
      /(?:for purchase at|paid to|to|at|towards)\s+([^,.\n]+?)(?=\s+(?:on|via|successful|ref|rrn|upi|\.|\,|$))/i,
    ];
    for (const pat of merchantPatterns) {
      const match = trimmed.match(pat);
      if (match?.[1]?.trim()) {
        merchant = match[1].trim();
        break;
      }
    }
  }

  if (!merchant) merchant = "Payment";
  merchant = merchant.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").trim() || "Payment";

  return {
    date: dateInfo.timestamp,
    merchant,
    amount: amountInfo.amount,
    isCredit: false,
    isDateMissing: dateInfo.isDateMissing,
    rawText: trimmed,
    referenceId,
  };
}

export const DATE_VARIANTS = ["date", "transaction date", "txn date", "posted date", "posting date", "time", "timestamp"];
export const MERCHANT_VARIANTS = ["merchant", "description", "narration", "vendor", "particulars", "receiver", "payee", "details"];
export const DEBIT_VARIANTS = ["debit", "withdrawal", "spent", "expense"];
export const CREDIT_VARIANTS = ["credit", "deposit", "income"];
export const AMOUNT_VARIANTS = ["amount", "value", "money", "transaction amount"];
export const CATEGORY_VARIANTS = [
  "category", "categories", "category name", "expense category", "expense type",
  "group", "bucket", "tag", "tags", "icon", "type", "particulars category"
];
export const NOTES_VARIANTS = ["notes", "comment", "memo", "remark", "reason"];
export const PAYMENT_APP_VARIANTS = ["payment app", "payment method", "app", "source", "account"];

export const autoDetectColumns = (headers: string[]): ColumnMapping => {
  const mapping: ColumnMapping = { date: null, merchant: null, amount: null, debit: null, credit: null, category: null, notes: null, paymentApp: null };

  headers.forEach(header => {
    const lower = header.toLowerCase().trim();
    if (!mapping.date && DATE_VARIANTS.includes(lower)) mapping.date = header;
    else if (!mapping.merchant && MERCHANT_VARIANTS.includes(lower)) mapping.merchant = header;
    else if (!mapping.debit && DEBIT_VARIANTS.includes(lower)) mapping.debit = header;
    else if (!mapping.credit && CREDIT_VARIANTS.includes(lower)) mapping.credit = header;
    else if (!mapping.amount && AMOUNT_VARIANTS.includes(lower)) mapping.amount = header;
    else if (!mapping.category && CATEGORY_VARIANTS.includes(lower)) mapping.category = header;
    else if (!mapping.notes && NOTES_VARIANTS.includes(lower)) mapping.notes = header;
    else if (!mapping.paymentApp && PAYMENT_APP_VARIANTS.includes(lower)) mapping.paymentApp = header;
  });

  return mapping;
};

export function processCsvRowsToCandidates(
  rows: any[],
  mapping: ColumnMapping,
  existingTxs: Transaction[] = [],
  availableCategories: Array<{ id: string; name: string; emoji?: string }> = []
): ParseImportResult {
  const candidates: UnifiedImportCandidate[] = [];
  const skipped: SkippedImportItem[] = [];
  const detectedMonths = new Set<string>();

  rows.forEach((row, i) => {
    const dateRaw = mapping.date ? String(row[mapping.date] || "") : "";
    const merchantRaw = mapping.merchant ? String(row[mapping.merchant] || "") : "Payment";
    const debitRaw = mapping.debit ? String(row[mapping.debit] || "") : "";
    const creditRaw = mapping.credit ? String(row[mapping.credit] || "") : "";
    const amountRaw = mapping.amount ? String(row[mapping.amount] || "") : "";
    const notesRaw = mapping.notes ? String(row[mapping.notes] || "") : "";
    const appRaw = mapping.paymentApp ? String(row[mapping.paymentApp] || "") : "CSV Import";

    const categoryRaw = mapping.category
      ? String(row[mapping.category] || "")
      : String(row["Category"] || row["category"] || row["Category Name"] || row["Categories"] || row["Icon"] || row["icon"] || "");

    // 1. Credit Column Check -> Skip Income
    if (creditRaw) {
      const credVal = parseFloat(creditRaw.replace(/[^\d.-]/g, ""));
      if (!isNaN(credVal) && credVal > 0) {
        skipped.push({ rawText: JSON.stringify(row), reason: "Credit / Income row" });
        return;
      }
    }

    // 2. Amount Extraction
    let finalAmount = 0;
    if (debitRaw) {
      finalAmount = Math.abs(parseFloat(debitRaw.replace(/[^\d.-]/g, "")) || 0);
    } else if (amountRaw) {
      const rawNum = parseFloat(amountRaw.replace(/[^\d.-]/g, ""));
      if (!isNaN(rawNum)) {
        if (rawNum < 0) {
          finalAmount = Math.abs(rawNum);
        } else {
          // If credit column exists and was zero, or narration indicates credit
          const lowerRow = JSON.stringify(row).toLowerCase();
          if (/\b(?:cr|credit|salary|deposit|refund)\b/.test(lowerRow) && !/\b(?:dr|debit)\b/.test(lowerRow)) {
            skipped.push({ rawText: JSON.stringify(row), reason: "Positive Credit row ignored" });
            return;
          }
          finalAmount = rawNum;
        }
      }
    }

    if (finalAmount <= 0) {
      skipped.push({ rawText: JSON.stringify(row), reason: "Zero or invalid debit amount" });
      return;
    }

    // 3. Date Info
    const dateInfo = parseDateInfo(dateRaw, "csv");
    detectedMonths.add(dateInfo.detectedMonth);

    const reasons: string[] = [];
    if (dateInfo.isDateMissing) reasons.push("DATE_MISSING");
    if (dateInfo.isDayMissing) reasons.push("MISSING_EXACT_DAY");

    const merchantClean = merchantRaw.trim() || "Payment";
    const refId = detectReferenceId(notesRaw || merchantRaw);

    const dupResult = classifyDuplicateStatus(
      { merchant: merchantClean, amount: finalAmount, timestamp: dateInfo.timestamp, referenceId: refId },
      existingTxs
    );

    const matchedCat = matchCategoryDynamic(categoryRaw, availableCategories);
    const categoryId = matchedCat !== "uncategorized" ? matchedCat : predictCategory(merchantClean);

    let candidateConfidence = 0.95;
    if (dateInfo.dateConfidence === "low") candidateConfidence -= 0.3;
    if (dateInfo.dateConfidence === "medium") candidateConfidence -= 0.15;
    if (dupResult.duplicateStatus === "possible_duplicate") candidateConfidence -= 0.25;

    const candidateStatus: "pending" | "confirmed" | "needs_review" =
      candidateConfidence < 0.8 || reasons.length > 0 || dupResult.duplicateStatus === "possible_duplicate"
        ? "pending"
        : "confirmed";

    candidates.push({
      id: `csv-${Date.now()}-${i}`,
      merchant: merchantClean,
      amount: finalAmount,
      timestamp: dateInfo.timestamp,
      categoryId,
      paymentApp: appRaw || "CSV Import",
      sourceType: "CSV",
      debitOrExpense: true,
      originalText: JSON.stringify(row),
      referenceId: refId,
      confidence: candidateConfidence,
      reasons,
      detectedMonth: dateInfo.detectedMonth,
      dateSource: dateInfo.dateSource,
      dateConfidence: dateInfo.dateConfidence,
      duplicateStatus: dupResult.duplicateStatus,
      possibleDuplicateOf: dupResult.existingId,
      status: candidateStatus,
    });
  });

  const monthArr = Array.from(detectedMonths).sort();
  const monthRangeLabel =
    monthArr.length === 0
      ? "Current Month"
      : monthArr.length === 1
      ? formatMonthYearLabel(monthArr[0])
      : `${formatMonthYearLabel(monthArr[0])} - ${formatMonthYearLabel(monthArr[monthArr.length - 1])}`;

  return { candidates, skipped, detectedMonthRange: monthRangeLabel };
}

export function extractTransactionsFromText(
  rawText: string,
  existingTxs: Transaction[] = [],
  defaultSourceType: "Text" | "Image Scan" = "Text",
  availableCategories: Array<{ id: string; name: string; emoji?: string }> = []
): ParseImportResult {
  const candidates: UnifiedImportCandidate[] = [];
  const skipped: SkippedImportItem[] = [];
  const detectedMonths = new Set<string>();

  if (isBinaryData(rawText)) {
    return { candidates: [], skipped: [{ rawText: "Image Binary File", reason: "Raw image binary data" }], detectedMonthRange: "Unknown" };
  }

  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);

  let count = 0;
  for (const line of lines) {
    // 1. Check if line is a pipe-delimited exported transaction (Date | Merchant | Category | Amount | PaymentApp)
    const pipeParts = line.split("|").map((p) => p.trim());
    if (pipeParts.length >= 4) {
      const rawDate = pipeParts[0];
      const merchant = pipeParts[1] || "Payment";
      const catRaw = pipeParts[2] || "";
      const amountRaw = pipeParts[3] || "0";
      const appRaw = pipeParts[4] || "Imported";

      const dateInfo = parseDateInfo(rawDate, "csv");
      const amount = parseAmount(amountRaw);
      const matchedCat = matchCategoryDynamic(catRaw, availableCategories);
      const categoryId = matchedCat !== "uncategorized" ? matchedCat : predictCategory(merchant);

      if (amount > 0) {
        count++;
        detectedMonths.add(dateInfo.detectedMonth);

        const dupResult = classifyDuplicateStatus(
          { merchant, amount, timestamp: dateInfo.timestamp },
          existingTxs
        );

        candidates.push({
          id: `import-${Date.now()}-${count}`,
          merchant,
          amount,
          timestamp: dateInfo.timestamp,
          categoryId,
          paymentApp: appRaw,
          sourceType: defaultSourceType,
          debitOrExpense: true,
          originalText: line,
          confidence: 0.98,
          reasons: [],
          detectedMonth: dateInfo.detectedMonth,
          dateSource: dateInfo.dateSource,
          dateConfidence: dateInfo.dateConfidence,
          duplicateStatus: dupResult.duplicateStatus,
          possibleDuplicateOf: dupResult.existingId,
          status: "confirmed",
        });
        continue;
      }
    }

    // 2. Standard SMS / Freeform line parsing
    const res = parseSmsLine(line);
    if (res && res.amount > 0 && !res.isCredit) {
      count++;
      const dateInfo = parseDateInfo(line, defaultSourceType === "Image Scan" ? "ocr" : "sms");
      detectedMonths.add(dateInfo.detectedMonth);

      const reasons: string[] = [];
      if (dateInfo.isDateMissing) reasons.push("DATE_MISSING");
      if (dateInfo.isDayMissing) reasons.push("MISSING_EXACT_DAY");

      const dupResult = classifyDuplicateStatus(
        { merchant: res.merchant, amount: res.amount, timestamp: dateInfo.timestamp, referenceId: res.referenceId },
        existingTxs
      );

      let conf = 0.9;
      if (dateInfo.dateConfidence === "low") conf -= 0.3;
      if (dupResult.duplicateStatus === "possible_duplicate") conf -= 0.25;

      const candStatus: "pending" | "confirmed" | "needs_review" =
        conf < 0.8 || reasons.length > 0 || dupResult.duplicateStatus === "possible_duplicate"
          ? "pending"
          : "confirmed";

      const matchedCatInLine = matchCategoryDynamic(line, availableCategories);
      const categoryId = matchedCatInLine !== "uncategorized" ? matchedCatInLine : predictCategory(res.merchant);

      candidates.push({
        id: `import-${Date.now()}-${count}`,
        merchant: res.merchant || "Payment",
        amount: res.amount,
        timestamp: dateInfo.timestamp,
        categoryId,
        paymentApp: defaultSourceType === "Image Scan" ? "Image Scan" : "Pasted Text",
        sourceType: defaultSourceType,
        debitOrExpense: true,
        originalText: line,
        referenceId: res.referenceId,
        confidence: conf,
        reasons,
        detectedMonth: dateInfo.detectedMonth,
        dateSource: dateInfo.dateSource,
        dateConfidence: dateInfo.dateConfidence,
        duplicateStatus: dupResult.duplicateStatus,
        possibleDuplicateOf: dupResult.existingId,
        status: candStatus,
      });
    } else if (res && res.isCredit) {
      skipped.push({ rawText: line, reason: "Income / Money received" });
    }
  }

  const monthArr = Array.from(detectedMonths).sort();
  const monthRangeLabel =
    monthArr.length === 0
      ? formatMonthYearLabel(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`)
      : monthArr.length === 1
      ? formatMonthYearLabel(monthArr[0])
      : `${formatMonthYearLabel(monthArr[0])} - ${formatMonthYearLabel(monthArr[monthArr.length - 1])}`;

  return { candidates, skipped, detectedMonthRange: monthRangeLabel };
}
