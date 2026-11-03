export type NotificationSourceType = "bank" | "sms" | "payment_app" | "manual" | "unknown";

export type MerchantConfidence = "high" | "medium" | "low";

export type ParsedTransaction = {
  amount: number;
  merchant: string;
  paymentApp: string;
  sourceType: NotificationSourceType;
  merchantConfidence: MerchantConfidence;
  confidence: number; // Numeric confidence between 0 and 1
  amountAmbiguous?: boolean;
  matchedOnlyNewVerb?: boolean;
};

export type ParsedRefund = {
  amount: number;
  merchant: string;
  timestamp: string;
  paymentApp: string;
  rawHash?: string;
};

export type TransactionLike = {
  amount?: number | string;
  merchant?: string;
  timestamp?: string;
  paymentApp?: string;
};

const BANK_APPS = [
  "com.sbi.upi",
  "com.sbi.oa",
  "com.sbi.lotusintouch",
  "com.snapwork.hdfc",
  "com.hdfcbank.android",
  "com.csam.icici.mobile.otpro.android",
  "com.icicibank.mobile",
  "com.icicibank.mobilebanking",
  "com.msf.kbank.mobile",
  "com.kotak.mbanking",
  "com.axis.mobile",
  "com.axis.open",
  "com.indicent.mobile",
  "com.indusind.mobile",
  "com.idfcfirstbank.mobile",
  "com.yesbank.mobile",
  "com.canarabank.mobile",
  "com.canarabank.ai1",
  "com.bob.mobile",
  "com.bankofbaroda.mconnect",
  "com.pnb.mbank",
  "com.pnb.one",
  "com.infrasofttech.uboi",
  "com.fedmobile",
  "com.rblbank.mobank",
  "com.sc.scmobile.in",
  "com.citibank.mobile.in",
  "corp.jupiter.money",
  "money.fi.app",
  "org.slicepay"
];

const SMS_APPS = [
  "com.google.android.apps.messaging",
  "com.samsung.android.messaging",
  "com.android.mms",
  "com.truecaller",
  "com.miui.smsextra",
  "com.miui.mms",
  "com.oneplus.mms",
  "com.heytap.mms",
  "com.coloros.mms",
  "com.vivo.mms",
  "com.motorola.messaging"
];

const PAYMENT_APPS = [
  "com.google.android.apps.nbu.paisa.user",
  "com.google.android.apps.nfc.phone",
  "com.phonepe.app",
  "net.one97.paytm",
  "com.cred.club",
  "com.dreamplug.credapp",
  "in.org.npci.upiapp",
  "in.amazon.mShop.android.shopping",
  "com.amazon.mShop.android.shopping",
  "com.naviapp",
  "com.mobikwik_new",
  "com.freecharge.android",
  "com.fampay.in",
  "com.tatadigital.tcp",
  "com.samsung.android.spay",
  "com.myairtelapp",
  "com.hdfcbank.payzapp"
];

const BANK_TEXT_WORDS = /\b(bank|a\/c|account|card|debit card|credit card|imps|neft|rtgs|atm|pos|upi|rrn|utr|txn|transaction|avl bal|available balance|bal|balance|ending|xx\d{2,}|vpa|inr|rs\.?)\b|₹/i;
const MONEY_AMOUNT_REGEX = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/gi;
const AMOUNT_ONLY_REGEX = /\b([\d,]+(?:\.\d{1,2})?)\b/;

const PRIMARY_DEBIT_VERBS = [
  /\bdebited\b/i,
  /\bdebit\b/i,
  /\bspent\b/i,
  /\bpaid\b/i,
  /\bsent\b/i,
  /\btransferred\b/i,
  /\btransfer\b/i,
  /\bpurchase\b/i,
  /\bwithdrawn\b/i,
  /\bauto-?debit\b/i,
  /\bautopay\s+debited\b/i,
  /\bpayment\s+(?:of|to|done|made|successful|completed)\b/i,
  /\btxn\s+of\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+done\b/i
];

const NEW_DEBIT_VERBS = [
  /\bdeducted\b/i,
  /\b(?:has been|was)\s+charged\b/i,
  /\bcharged\s+(?:on|to|at|for|\d)\b/i,
  /\bwithdrawal\b/i,
  /\bused\s+at\b/i,
  /\btxn\s+of\b/i,
  /\bpurchase\s+of\b/i
];

const REJECT_FUTURE_OR_REMINDER = /\b(will be debited|to be debited|will be charged|scheduled|due on|reminder|statement|mini\s*statement|bill generated|minimum due)\b/i;
const REJECT_FAILED_TRANSACTIONS = /\b(failed|declined|unsuccessful|rejected)\b/i;

const INCOMING_OR_REVERSAL_WORDS = /\b(received|credited|credit|refund|reversal|reversed|salary|loan disbursed|interest credited)\b/i;
const OUTGOING_AMOUNT_WORDING = /(?:debited|debit|spent|paid|sent|transferred|transfer|purchase|withdrawn|auto-?debit|payment|txn\s+of|deducted|charged|withdrawal|used\s+at)\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?|[\d,]+(?:\.\d{1,2})?\s*(?:debited|spent|paid|sent|transferred|withdrawn|deducted|charged|withdrawal|used\s+at)\b/i;
const REAL_OTP_CONTEXT = /\b(otp|one-?time password|verification code|security code|do not share|auth code)\b/i;
const PROMO_WORDS = /\b(coupon|offer|discount|sale|deal|voucher|promo|promocode|win|won|scratch card|eligible|pre-approved|preapproved|apply now|limited period|valid till|expires|flat|flat off|off|shop now|refer|contest|lucky draw|gift card|terms apply|t&c|tnc|up to|upto|use code|claim|earn|enjoy|cashback)\b/i;
const CHAT_GROUP_SUMMARY = /\b(\d+\s+new\s+messages?|\d+\s+unread\s+messages?|group\s+chat)\b/i;

const LEADING_FILLER_REGEX = /^(?:transaction\s+(?:at|to|for|of)|payment\s+(?:at|to|for|of)|purchase\s+(?:at|to|for|of)|spent\s+(?:at|on|for)|used\s+at|upi\s*-\s*|info\s*:\s*|towards\s+|vpa\s+)+/gi;

const BANK_MERCHANT_PATTERNS = [
  /\bat\s+([^.,;\n]+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|$)/i,
  /\bto\s+([^.,;\n]+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|$)/i,
  /\bfor\s+([^.,;\n]+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|$)/i,
  /\bUPI\/[^\/]+\/([^.,;\n\/]+)/i,
  /\bInfo:\s*([^.,;\n]+)/i,
  /\btowards\s+([^.,;\n]+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|$)/i,
  /\bVPA\s+([^.,;\n]+?)(?=[.,;]|$)/i
];

const MANUAL_MERCHANT_PATTERNS = [
  ...BANK_MERCHANT_PATTERNS,
  /^(?:₹|rs\.?|inr)?\s*[\d,.]+\s+(?:at|to|for|on)\s+([^.,;\n]+)/i,
  /^([^.,;\n]+?)\s+(?:₹|rs\.?|inr)?\s*[\d,.]+$/i,
  /^(?:₹|rs\.?|inr)?\s*[\d,.]+\s+([^.,;\n]+)$/i
];

const PAYMENT_APP_MERCHANT_PATTERNS = [
  /\bpaid\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+([^.,;\n]+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|$)/i,
  /\bpaid\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+at\s+([^.,;\n]+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|$)/i,
  /\bpaid\s+to\s+([^.,;\n]+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\bsent\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+([^.,;\n]+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|$)/i,
  /\bsent\s+to\s+([^.,;\n]+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\bpayment\s+of\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+([^.,;\n]+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|$)/i,
  /\bpayment\s+to\s+([^.,;\n]+?)\s+of\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\btransferred\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+([^.,;\n]+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|$)/i,
  /\btransferred\s+to\s+([^.,;\n]+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i
];

const GENERIC_MERCHANT_BY_SOURCE: Record<NotificationSourceType, string> = {
  bank: "Bank Debit",
  sms: "Bank Debit",
  payment_app: "UPI Payment",
  manual: "Payment",
  unknown: "Payment"
};

export function getNotificationSourceType(appName: string): NotificationSourceType {
  const app = appName.toLowerCase().trim();
  if (!app || app === "auto-detected") return "sms";
  if (app === "magic scan" || app === "simulated") return "manual";
  if (BANK_APPS.some((packageName) => app === packageName || app.includes(packageName)) || app.includes("bank") || app.includes("mbank") || app.includes("hdfc") || app.includes("icici") || app.includes("sbi") || app.includes("axis") || app.includes("kotak")) return "bank";
  if (SMS_APPS.some((packageName) => app === packageName || app.includes(packageName)) || app.includes("messaging") || app.includes(".mms") || app.includes("sms") || app.includes("message")) return "sms";
  if (PAYMENT_APPS.some((packageName) => app === packageName || app.includes(packageName)) || app.includes("paisa") || app.includes("wallet") || app.includes("pay") || app.includes("gpay") || app.includes("phonepe") || app.includes("paytm") || app.includes("cred")) return "payment_app";
  return "sms";
}

export function isSupportedNotificationApp(appName?: string): boolean {
  return true;
}

export function shouldAutoCaptureSource(appName?: string): boolean {
  return true;
}

export function getAutoCategoryId(merchantName: string): string {
  const merchant = normalizeMerchantForComparison(merchantName);

  if (merchant.includes("zomato") || merchant.includes("swiggy") || merchant.includes("starbucks") || merchant.includes("restaurant") || merchant.includes("food")) {
    return "food";
  }
  if (merchant.includes("amazon") || merchant.includes("flipkart") || merchant.includes("myntra") || merchant.includes("shopping")) {
    return "shopping";
  }
  if (merchant.includes("uber") || merchant.includes("ola") || merchant.includes("petrol") || merchant.includes("fuel") || merchant.includes("travel") || merchant.includes("rapido")) {
    return "travel";
  }
  if (merchant.includes("grocery") || merchant.includes("blinkit") || merchant.includes("zepto") || merchant.includes("bigbasket")) {
    return "grocery";
  }
  if (merchant.includes("bill") || merchant.includes("recharge") || merchant.includes("electricity") || merchant.includes("airtel") || merchant.includes("jio")) {
    return "bills";
  }

  return "uncategorized";
}

export function normalizeMerchantForComparison(value: string | undefined | null): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9@ ]+/g, " ")
    .replace(/\b(pvt|ltd|private|limited|india|upi|pay|payments|merchant|store|online)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function computeRawHash(rawText: string): string {
  if (!rawText) return "";
  const norm = rawText.toLowerCase().replace(/\s+/g, "").trim();

  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    const char = norm.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}`;
}

export function isDuplicateParsedTransaction(
  transactions: TransactionLike[],
  parsed: ParsedTransaction,
  now = Date.now(),
  duplicateWindowMs = 10 * 60 * 1000
): boolean {
  const parsedMerchant = normalizeMerchantForComparison(parsed.merchant);

  return transactions.some((transaction) => {
    const transactionAmount = Number(transaction.amount);
    const transactionTime = new Date(transaction.timestamp || "").getTime();
    if (transactionAmount !== parsed.amount || isNaN(transactionTime)) return false;
    if (Math.abs(now - transactionTime) > duplicateWindowMs) return false;

    const existingMerchant = normalizeMerchantForComparison(transaction.merchant);
    if (!existingMerchant || !parsedMerchant) return true;
    if (existingMerchant === parsedMerchant) return true;

    return (
      existingMerchant.includes(parsedMerchant) ||
      parsedMerchant.includes(existingMerchant) ||
      existingMerchant === "bank debit" ||
      parsedMerchant === "bank debit" ||
      existingMerchant === "upi payment" ||
      parsedMerchant === "upi payment" ||
      existingMerchant === "payment" ||
      parsedMerchant === "payment"
    );
  });
}

export function getDebitVerbMatchStatus(text: string): { hasDebitIntent: boolean; matchedOnlyNewVerb: boolean } {
  const hasPrimary = PRIMARY_DEBIT_VERBS.some((regex) => regex.test(text));
  const hasNew = NEW_DEBIT_VERBS.some((regex) => regex.test(text));
  const hasDebitIntent = hasPrimary || hasNew;
  const matchedOnlyNewVerb = !hasPrimary && hasNew;
  return { hasDebitIntent, matchedOnlyNewVerb };
}

function hasOutgoingPaymentIntent(text: string): boolean {
  return getDebitVerbMatchStatus(text).hasDebitIntent;
}

function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function cleanMerchantCandidate(value: string): string {
  if (!value) return "";

  let cleaned = value.trim();

  // 1. Strip VPA handles
  cleaned = cleaned.replace(/@[a-zA-Z0-9.-]+/g, "");

  // 2. Strip leading filler phrases
  let previous = "";
  while (cleaned !== previous) {
    previous = cleaned;
    cleaned = cleaned.replace(LEADING_FILLER_REGEX, "").trim();
  }

  // 3. Strip trailing reference numbers, UTRs, dates, status words
  cleaned = cleaned
    .replace(/\b(?:ref|reference|upi\s*ref|txn\s*id|transaction\s*id|rrn|utr)\b.*$/i, "")
    .replace(/\b(?:success(?:ful(?:ly)?)?|completed|done|debited|paid|sent|spent|deducted|charged)\b.*$/i, "")
    .replace(/\b(?:on|via|using|from)\b.*$/i, "")
    .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/gi, "")
    .replace(/\b(?:xx|x)\d+\b/gi, "")
    .replace(/\b\d{8,}\b/g, "")
    .replace(/\b\d{1,2}[-/\.](?:\d{1,2}|[a-z]{3})[-/\.]\d{2,4}\b/gi, "")
    .replace(/\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d{0,4}\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/^[.:\-\s]+|[.:\-\s]+$/g, "")
    .trim();

  // 4. Strip trailing generic nouns if preceded by a merchant name
  cleaned = cleaned.replace(/\s+(?:purchase|transaction|payment|store|online)$/i, "").trim();

  return toTitleCase(cleaned);
}

function isConfidentMerchant(value: string): boolean {
  const merchant = cleanMerchantCandidate(value);
  if (!merchant || merchant.length < 2 || merchant.length > 48) return false;
  if (!/[a-z]/i.test(merchant)) return false;
  if (/^\d+$/.test(merchant.replace(/\s/g, ""))) return false;

  const lower = merchant.toLowerCase().trim();

  const PURE_GENERIC = new Set([
    "account", "a/c", "card", "bank", "debit", "credit", "txn", "transaction",
    "payment", "upi", "ref", "reference", "rrn", "id", "inr", "rs", "bal",
    "balance", "available", "ending", "sent", "paid", "spent", "debited",
    "successful", "completed", "done", "using", "via", "on", "unknown"
  ]);

  if (PURE_GENERIC.has(lower)) return false;

  const words = merchant.split(/\s+/);
  if (words.length > 6) return false;

  return true;
}

function extractMerchant(text: string, sourceType: NotificationSourceType): { merchant: string; confidence: MerchantConfidence } {
  let patterns = BANK_MERCHANT_PATTERNS;
  if (sourceType === "payment_app") patterns = [...PAYMENT_APP_MERCHANT_PATTERNS, ...BANK_MERCHANT_PATTERNS];
  if (sourceType === "manual") patterns = MANUAL_MERCHANT_PATTERNS;

  for (const pattern of patterns) {
    const match = text.match(pattern);
    const rawMerchant = match?.[1] ? cleanMerchantCandidate(match[1]) : "";
    if (rawMerchant && isConfidentMerchant(rawMerchant)) {
      return { merchant: rawMerchant, confidence: sourceType === "unknown" ? "medium" : "high" };
    }
  }

  return { merchant: GENERIC_MERCHANT_BY_SOURCE[sourceType], confidence: "low" };
}

function parseAmount(text: string, sourceType: NotificationSourceType = "unknown"): { amount: number | null; count: number; ambiguous: boolean } {
  // Ignore amounts explicitly labelled balance, fee, limit, or cashback
  const cleanText = text.replace(/(?:avl\s*bal|available\s*balance|bal|balance|limit|limit\s*left|cashback|convenience\s*fee|fee)\s*(?:is|of|[:.-])?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?/gi, "");

  const matches = Array.from(cleanText.matchAll(MONEY_AMOUNT_REGEX));
  const candidateAmounts: { amount: number; index: number; isDebitTied: boolean }[] = [];

  const DEBIT_PROXIMITY_REGEX = /(?:debited|debit|spent|paid|sent|transferred|transfer|purchase|withdrawn|auto-?debit|payment|txn\s+of|deducted|charged|withdrawal|used\s+at)\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+|[\d,]+\s*(?:debited|spent|paid|sent|transferred|withdrawn|deducted|charged|withdrawal|used\s+at)/gi;
  const debitMatches = Array.from(cleanText.matchAll(DEBIT_PROXIMITY_REGEX));

  for (const match of matches) {
    if (match[1]) {
      const raw = match[1].replace(/,/g, "");
      const val = parseFloat(raw);
      if (!isNaN(val) && val > 0) {
        const index = match.index || 0;
        const isDebitTied = debitMatches.some((m) => {
          const mIdx = m.index || 0;
          return Math.abs(index - mIdx) < 50;
        });
        candidateAmounts.push({ amount: val, index, isDebitTied });
      }
    }
  }

  if (candidateAmounts.length === 0 && sourceType === "manual") {
    const manualMatch = text.match(AMOUNT_ONLY_REGEX);
    if (manualMatch?.[1]) {
      const val = parseFloat(manualMatch[1].replace(/,/g, ""));
      if (!isNaN(val) && val > 0) return { amount: val, count: 1, ambiguous: false };
    }
  }

  if (candidateAmounts.length === 0) return { amount: null, count: 0, ambiguous: false };

  // Prioritize debit-tied amounts
  const tiedAmounts = candidateAmounts.filter((c) => c.isDebitTied);
  if (tiedAmounts.length > 0) {
    const uniqueTied = Array.from(new Set(tiedAmounts.map((a) => a.amount)));
    const chosen = tiedAmounts[0].amount;
    const ambiguous = uniqueTied.length > 1;
    return { amount: chosen, count: candidateAmounts.length, ambiguous };
  }

  const uniqueAmounts = Array.from(new Set(candidateAmounts.map((a) => a.amount)));
  const chosen = candidateAmounts[0].amount;
  const ambiguous = uniqueAmounts.length > 1;
  return { amount: chosen, count: candidateAmounts.length, ambiguous };
}

function shouldRejectText(text: string, sourceType: NotificationSourceType): boolean {
  if (!text.trim()) return true;

  if (CHAT_GROUP_SUMMARY.test(text)) return true;
  if (REAL_OTP_CONTEXT.test(text)) return true;
  if (REJECT_FUTURE_OR_REMINDER.test(text)) return true;
  if (REJECT_FAILED_TRANSACTIONS.test(text)) return true;

  if ((sourceType === "bank" || sourceType === "sms") && !BANK_TEXT_WORDS.test(text)) {
    return true;
  }

  const { hasDebitIntent } = getDebitVerbMatchStatus(text);
  const { amount } = parseAmount(text, sourceType);
  const hasStrongDebitIntent = hasDebitIntent && amount !== null;

  // Incoming-money notifications may include balance/debit wording in a
  // combined payload. Accept an expense only when the debit wording is tied
  // directly to an amount, not merely present somewhere in the message.
  if (INCOMING_OR_REVERSAL_WORDS.test(text) && !OUTGOING_AMOUNT_WORDING.test(text)) {
    return true;
  }

  if (hasStrongDebitIntent) {
    // Strong debit intent present!
    // Reject only if it's purely an incoming reversal/salary without debit
    if (/\b(refund|reversal|reversed|salary|loan disbursed)\b/i.test(text) && !/\b(debited|spent|paid|sent|transferred|deducted|charged|withdrawal|used\s+at)\b/i.test(text)) {
      return true;
    }
    // Do NOT reject for words like reward, rewards, claim, earn, points, save
  } else {
    // No strong debit intent!
    if (INCOMING_OR_REVERSAL_WORDS.test(text)) return true;
    if (PROMO_WORDS.test(text)) return true;
    if (sourceType !== "manual") return true;
  }

  return false;
}

export function parseNotification(text: string, appName: string, isKnownMerchant: boolean = false): ParsedTransaction | null {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  const sourceType = getNotificationSourceType(appName);

  if (shouldRejectText(normalizedText, sourceType)) return null;

  const { amount, count: amountCount, ambiguous } = parseAmount(normalizedText, sourceType);
  if (!amount) return null;

  const merchantResult = extractMerchant(normalizedText, sourceType);
  const { matchedOnlyNewVerb } = getDebitVerbMatchStatus(normalizedText);

  let confidenceScore = 0.9;
  if (merchantResult.confidence === "low") confidenceScore -= 0.35;
  if (sourceType === "unknown") confidenceScore -= 0.25;
  if (amountCount > 1) confidenceScore -= 0.15;
  if (ambiguous) confidenceScore -= 0.25;
  if (normalizedText.length < 25) confidenceScore -= 0.1;

  if (matchedOnlyNewVerb && !isKnownMerchant) {
    confidenceScore = Math.min(confidenceScore, 0.70);
  }

  confidenceScore = Math.max(0.1, Math.min(1.0, confidenceScore));

  return {
    amount,
    merchant: merchantResult.merchant,
    paymentApp: appName,
    sourceType,
    merchantConfidence: merchantResult.confidence,
    confidence: confidenceScore,
    amountAmbiguous: ambiguous,
    matchedOnlyNewVerb,
  };
}

export function parseRefund(text: string, appName: string): ParsedRefund | null {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  if (!normalizedText) return null;

  // Cashback is NOT a refund
  if (/\bcashback\b/i.test(normalizedText)) return null;

  // Strictly check for refund / reversal keywords, NOT salary/credit
  if (!/\b(refund|reversal|reversed)\b/i.test(normalizedText)) return null;
  if (/\b(salary|credited|credit)\b/i.test(normalizedText) && !/\b(refund|reversal|reversed)\b/i.test(normalizedText)) {
    return null;
  }

  const { amount } = parseAmount(normalizedText, "unknown");
  if (!amount) return null;

  const sourceType = getNotificationSourceType(appName);
  const merchantResult = extractMerchant(normalizedText, sourceType);

  return {
    amount,
    merchant: merchantResult.merchant,
    timestamp: new Date().toISOString(),
    paymentApp: appName,
    rawHash: computeRawHash(normalizedText),
  };
}
