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
  directionUnknown?: boolean;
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

const BANK_CREDIT_DEBIT_ABBR_OUTGOING = [
  /\b(?:a\/c|account|card|\d{4,})\s+dr\b/i,
  /\bdr(?:\s+by|\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+)\b/i,
];

const BANK_CREDIT_DEBIT_ABBR_INCOMING = [
  /\b(?:a\/c|account|card|\d{4,})\s+cr\b/i,
  /\bcr(?:\s+by|\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+)\b/i,
];

const PRIMARY_DEBIT_VERBS_EXCLUSIVE = [
  /\bdebited\b/i,
  /\bspent\b/i,
  /\bpaid\s+(?:to|at|for)\b/i,
  /\bpaid\b/i,
  /\bwithdrawn\b/i,
  /\bsent\s+to\b/i,
  /\bsent\b/i,
  ...BANK_CREDIT_DEBIT_ABBR_OUTGOING,
  /\bauto-?debit\b/i,
  /\bautopay\s+debited\b/i,
  /\btransferred?\s+to\b/i,
  /\btransfer\s+to\b/i,
  /\bpurchase\s+(?:of|at|done|for)\b/i,
  /\bpayment\s+(?:of|to|done|made|successful|completed)\b/i,
];

const NEW_DEBIT_VERBS = [
  /\bdeducted\b/i,
  /\b(?:has been|was)\s+charged\b/i,
  /\bcharged\s+(?:on|to|at|for|\d)\b/i,
  /\bwithdrawal\b/i,
  /\bused\s+(?:for|at|on)\b/i,
];

const STRONG_OUTGOING_VERBS = [
  ...PRIMARY_DEBIT_VERBS_EXCLUSIVE,
  ...NEW_DEBIT_VERBS,
  /\btransferred?\s+to\b/i,
  /\btransfer\s+to\b/i,
  /\bpurchase\s+(?:at|done|for)\b/i,
  /\bpayment\s+(?:to|done|made|successful|completed)\b/i,
];

const STRONG_INCOMING_VERBS = [
  /\bpaid\s+you\b/i,
  /\bsent\s+you\b/i,
  /\b(?:received|recived|recieved|recvd|rcvd|rec'd|recd)\s+(?:from|via|by|in)\b/i,
  /\b(?:received|recived|recieved|recvd|rcvd|rec'd|recd)\b/i,
  /\b(?:credited|crdtd|credted|cr'd)\b/i,
  /\bdeposited\b/i,
  /\badded\s+to\b/i,
  /\bin\s+your\s+[a-z0-9\s]*?(?:bank|account|a\/c|ac|card)\b/i,
  ...BANK_CREDIT_DEBIT_ABBR_INCOMING,
  /\brefunded?\b/i,
  /\breversal\b/i,
  /\breversed\b/i,
  /\bsalary\b/i,
  /\bloan\s+disbursed\b/i,
  /\binterest\s+credited\b/i,
  /\bcashback\b/i,
  /\breward\b/i,
];

const WEAK_SIGNALS = [
  /\bdebit\b/i,
  /\btransfer\b/i,
  /\btransferred\b/i,
  /\bpurchase\b/i,
  /\bpurchase\s+of\b/i,
  /\bpayment\b/i,
  /\bpayment\s+of\b/i,
  /\btxn\s+of\b/i,
  /\btxn\b/i,
];

export type Direction = "debit" | "credit" | "unknown";

function getSentenceForIndex(text: string, targetIndex: number): { sentence: string; sentenceStart: number } {
  const parts = Array.from(text.matchAll(/(?:[^.!?;\n]|[.!?](?!\s+[A-Z]))+[.!?;\n]*/g));

  for (const match of parts) {
    if (typeof match.index === "number") {
      const start = match.index;
      const end = start + match[0].length;
      if (targetIndex >= start && targetIndex <= end) {
        return { sentence: match[0], sentenceStart: start };
      }
    }
  }

  return { sentence: text, sentenceStart: 0 };
}

export function classifyDirection(text: string, targetIndex: number = 0): Direction {
  const { sentence, sentenceStart } = getSentenceForIndex(text, targetIndex);
  const localTargetIndex = targetIndex - sentenceStart;

  let closestOutgoingDist = Infinity;
  let closestIncomingDist = Infinity;

  // Exceptions for incoming phrases containing "paid", "sent" or typos of "received" / "in your bank account"
  if (
    /\b(?:paid|sent)\s+you\b/i.test(sentence) ||
    /\b(?:received|recived|recieved|recvd|rcvd|rec'd|recd)\s+(?:from|via|by|in)\b/i.test(sentence) ||
    /\b(?:received|recived|recieved|recvd|rcvd|rec'd|recd)\b/i.test(sentence) ||
    /\bin\s+your\s+[a-z0-9\s]*?(?:bank|account|a\/c|ac|card)\b/i.test(sentence)
  ) {
    closestIncomingDist = 0;
  }

  for (const regex of STRONG_OUTGOING_VERBS) {
    if (/\b(?:paid|sent)\s+you\b/i.test(sentence) && (regex.source.includes("paid") || regex.source.includes("sent"))) {
      continue;
    }
    const matches = Array.from(sentence.matchAll(new RegExp(regex.source, regex.flags + "g")));
    for (const match of matches) {
      if (typeof match.index === "number") {
        const dist = Math.abs(match.index - localTargetIndex);
        if (dist < closestOutgoingDist) closestOutgoingDist = dist;
      }
    }
  }

  for (const regex of STRONG_INCOMING_VERBS) {
    const matches = Array.from(sentence.matchAll(new RegExp(regex.source, regex.flags + "g")));
    for (const match of matches) {
      if (typeof match.index === "number") {
        const dist = Math.abs(match.index - localTargetIndex);
        if (dist < closestIncomingDist) closestIncomingDist = dist;
      }
    }
  }

  if (closestIncomingDist < closestOutgoingDist) return "credit";
  if (closestOutgoingDist < closestIncomingDist) return "debit";

  return "unknown";
}

const PRIMARY_DEBIT_VERBS = STRONG_OUTGOING_VERBS;

const REJECT_FUTURE_OR_REMINDER = /\b(will be debited|to be debited|will be charged|scheduled|due on|reminder|statement|mini\s*statement|bill generated|minimum due|mandate created|collect request|requesting money)\b/i;
const REJECT_FAILED_TRANSACTIONS = /\b(failed|declined|unsuccessful|rejected)\b/i;

const INCOMING_OR_REVERSAL_WORDS = /\b(received|recived|recieved|recvd|rcvd|recd|credited|crdtd|credted|credit|refund|reversal|reversed|salary|loan disbursed|interest credited|cashback)\b/i;
const OUTGOING_AMOUNT_WORDING = /(?:debited|debit|spent|paid|sent|transferred|transfer|purchase|withdrawn|auto-?debit|payment|txn\s+of|deducted|charged|withdrawal|used\s+at|dr)\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?|[\d,]+(?:\.\d{1,2})?\s*(?:debited|spent|paid|sent|transferred|withdrawn|deducted|charged|withdrawal|used\s+at|dr)\b/i;
const REAL_OTP_CONTEXT = /\b(otp|one-?time password|verification code|security code|do not share|auth code)\b/i;
const PROMO_WORDS = /\b(coupon|offer|discount|sale|deal|voucher|promo|promocode|win|won|scratch card|eligible|pre-?approved|approved|apply now|limited period|valid till|expires|flat|flat off|off|shop now|refer|contest|lucky draw|gift card|terms apply|t&c|tnc|up to|upto|use code|claim|earn|enjoy)\b/i;
const CHAT_GROUP_SUMMARY = /\b(\d+\s+new\s+messages?|\d+\s+unread\s+messages?|group\s+chat)\b/i;

const LEADING_FILLER_REGEX = /^(?:transaction\s+(?:at|to|for|of)|payment\s+(?:at|to|for|of)|purchase\s+(?:at|to|for|of)|spent\s+(?:at|on|for)|used\s+at|upi\s*-\s*|info\s*:\s*|towards\s+|vpa\s+)+/gi;

const BANK_MERCHANT_PATTERNS = [
  /\bat\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|\n|$)/i,
  /\bto\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|\n|$)/i,
  /\bfor\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|\n|$)/i,
  /\bUPI\/[^\/]+\/([^.,;\n\/]+)/i,
  /\bInfo:\s*([^.,;\n]+)/i,
  /\btowards\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|ref|reference|rrn|upi|avl|available|bal|balance)\b|[.,;]|\n|$)/i,
  /\bVPA\s+([^.,;\n]+?)(?=[.,;]|$)/i
];

const MANUAL_MERCHANT_PATTERNS = [
  ...BANK_MERCHANT_PATTERNS,
  /^(?:₹|rs\.?|inr)?\s*[\d,.]+\s+(?:at|to|for|on)\s+([^.,;\n]+)/i,
  /^([^.,;\n]+?)\s+(?:₹|rs\.?|inr)?\s*[\d,.]+$/i,
  /^(?:₹|rs\.?|inr)?\s*[\d,.]+\s+([^.,;\n]+)$/i
];

const PAYMENT_APP_MERCHANT_PATTERNS = [
  /\bpaid\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|\n|$)/i,
  /\bpaid\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+at\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|\n|$)/i,
  /\bpaid\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\bsent\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|\n|$)/i,
  /\bsent\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\bpayment\s+of\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|\n|$)/i,
  /\bpayment\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)\s+of\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i,
  /\btransferred\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)(?=\s+(?:on|via|using|from|ref|reference|upi|success|successful|completed)\b|[.,;]|\n|$)/i,
  /\btransferred\s+to\s+((?:Dr\.|Mr\.|Mrs\.|St\.|[^.,;\n])+?)\s+(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/i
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
  const hasPrimary = PRIMARY_DEBIT_VERBS_EXCLUSIVE.some((regex) => regex.test(text));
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

function parseAmount(text: string, sourceType: NotificationSourceType = "unknown"): { amount: number | null; count: number; ambiguous: boolean; primaryIndex?: number } {
  // Ignore amounts explicitly labelled balance, fee, limit, or cashback/rewards while preserving exact character offsets
  let cleanText = text.replace(/(?:avl\s*bal|available\s*balance|bal|balance|limit|limit\s*left|convenience\s*fee|fee)\s*(?:in|is|of|[:.-])?\s*(?:your\s+[A-Za-z0-9/\s]+\s+)?(?:is|of)?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?/gi, (m) => " ".repeat(m.length));
  // Order A (keyword before amount): "cashback Rs 50", "cashback of ₹50"
  cleanText = cleanText.replace(/(?:cashback|reward\s*points?|rewards\s*points?|points|bonus)\s*(?:is|of|[:.-])?\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?/gi, (m) => " ".repeat(m.length));
  // Order B (amount before keyword): "Rs 50 cashback", "₹50 cashback", "Rs. 50 cashback"
  cleanText = cleanText.replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?\s*(?:cashback|reward\s*points?|rewards\s*points?|points|bonus)\b/gi, (m) => " ".repeat(m.length));

  const matches = Array.from(cleanText.matchAll(MONEY_AMOUNT_REGEX));
  const candidateAmounts: { amount: number; index: number; isDebitTied: boolean }[] = [];

  const DEBIT_PROXIMITY_REGEX = /(?:debited|debit|spent|paid|sent|transferred|transfer|purchase|withdrawn|auto-?debit|payment|txn\s+of|deducted|charged|withdrawal|used\s+at|dr)\s*[:.-]?\s*(?:₹|rs\.?|inr)?\s*[\d,]+|[\d,]+\s*(?:debited|spent|paid|sent|transferred|withdrawn|deducted|charged|withdrawal|used\s+at|dr)/gi;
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
      if (!isNaN(val) && val > 0) return { amount: val, count: 1, ambiguous: false, primaryIndex: 0 };
    }
  }

  if (candidateAmounts.length === 0) return { amount: null, count: 0, ambiguous: false };

  // Prioritize debit-tied amounts
  const tiedAmounts = candidateAmounts.filter((c) => c.isDebitTied);
  if (tiedAmounts.length > 0) {
    const uniqueTied = Array.from(new Set(tiedAmounts.map((a) => a.amount)));
    const chosen = tiedAmounts[0];
    const ambiguous = uniqueTied.length > 1;
    return { amount: chosen.amount, count: candidateAmounts.length, ambiguous, primaryIndex: chosen.index };
  }

  const uniqueAmounts = Array.from(new Set(candidateAmounts.map((a) => a.amount)));
  const chosen = candidateAmounts[0];
  const ambiguous = uniqueAmounts.length > 1;
  return { amount: chosen.amount, count: candidateAmounts.length, ambiguous, primaryIndex: chosen.index };
}

function shouldRejectText(text: string, sourceType: NotificationSourceType): { reject: boolean; reason?: string } {
  if (!text.trim()) return { reject: true, reason: "EMPTY_TEXT" };

  if (CHAT_GROUP_SUMMARY.test(text)) return { reject: true, reason: "CHAT_GROUP_SUMMARY" };
  if (REAL_OTP_CONTEXT.test(text)) return { reject: true, reason: "OTP_NOTIFICATION" };
  if (REJECT_FUTURE_OR_REMINDER.test(text)) return { reject: true, reason: "FUTURE_OR_REMINDER" };
  if (REJECT_FAILED_TRANSACTIONS.test(text)) return { reject: true, reason: "FAILED_TRANSACTION" };

  if ((sourceType === "bank" || sourceType === "sms") && !BANK_TEXT_WORDS.test(text)) {
    return { reject: true, reason: "NON_BANK_TEXT" };
  }

  const { amount, primaryIndex } = parseAmount(text, sourceType);
  const direction = classifyDirection(text, primaryIndex || 0);

  if (direction === "credit") {
    return { reject: true, reason: "INCOMING_CREDIT_OR_CASHBACK" };
  }

  if (direction === "unknown" && PROMO_WORDS.test(text)) {
    return { reject: true, reason: "PROMO_OFFER" };
  }

  return { reject: false };
}

export function parseNotification(text: string, appName: string, isKnownMerchant: boolean = false): ParsedTransaction | null {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  const sourceType = getNotificationSourceType(appName);

  const rejection = shouldRejectText(normalizedText, sourceType);
  if (rejection.reject) return null;

  const { amount, count: amountCount, ambiguous, primaryIndex } = parseAmount(normalizedText, sourceType);
  if (!amount) return null;

  const direction = classifyDirection(normalizedText, primaryIndex || 0);
  if (direction === "credit") return null;

  const merchantResult = extractMerchant(normalizedText, sourceType);
  const { matchedOnlyNewVerb } = getDebitVerbMatchStatus(normalizedText);
  const isUnknownDirection = direction === "unknown";

  let confidenceScore = 0.9;
  if (merchantResult.confidence === "low") confidenceScore -= 0.35;
  if (sourceType === "unknown") confidenceScore -= 0.25;
  if (amountCount > 1 && ambiguous) confidenceScore -= 0.15;
  if (ambiguous) confidenceScore -= 0.25;
  if (normalizedText.length < 25) confidenceScore -= 0.1;

  if ((matchedOnlyNewVerb || isUnknownDirection) && !isKnownMerchant) {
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
    directionUnknown: isUnknownDirection,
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
