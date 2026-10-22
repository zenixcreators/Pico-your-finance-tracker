import { Transaction, Category } from "@/state/MoneyStore";

export type RawImportRow = Record<string, string>;

export type ColumnMapping = {
  date: string | null;
  merchant: string | null;
  amount: string | null;
  category: string | null;
  notes: string | null;
  paymentApp: string | null;
};

const DATE_VARIANTS = ["date", "transaction date", "txn date", "posted date", "posting date", "time", "timestamp"];
const MERCHANT_VARIANTS = ["merchant", "description", "narration", "vendor", "particulars", "receiver", "payee", "details", "reference"];
const AMOUNT_VARIANTS = ["amount", "debit", "spent", "expense", "value", "money", "transaction amount"];
const CATEGORY_VARIANTS = ["category", "expense type", "group", "bucket", "label"];
const NOTES_VARIANTS = ["notes", "comment", "memo", "remark", "reason"];
const PAYMENT_APP_VARIANTS = ["payment app", "payment method", "app", "source", "account"];

export const autoDetectColumns = (headers: string[]): ColumnMapping => {
  const mapping: ColumnMapping = { date: null, merchant: null, amount: null, category: null, notes: null, paymentApp: null };

  headers.forEach(header => {
    const lower = header.toLowerCase().trim();
    if (!mapping.date && DATE_VARIANTS.includes(lower)) mapping.date = header;
    else if (!mapping.merchant && MERCHANT_VARIANTS.includes(lower)) mapping.merchant = header;
    else if (!mapping.amount && AMOUNT_VARIANTS.includes(lower)) mapping.amount = header;
    else if (!mapping.category && CATEGORY_VARIANTS.includes(lower)) mapping.category = header;
    else if (!mapping.notes && NOTES_VARIANTS.includes(lower)) mapping.notes = header;
    else if (!mapping.paymentApp && PAYMENT_APP_VARIANTS.includes(lower)) mapping.paymentApp = header;
  });

  return mapping;
};

export const parseAmount = (raw: string): number => {
  if (!raw) return 0;
  // Remove currency symbols, commas, and handle tab/whitespace
  const cleaned = String(raw).replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.abs(num);
};

export const parseDate = (raw: string): string => {
  if (!raw) return new Date().toISOString();

  // Try direct parsing first (handles ISO strings like 2026-08-07T...)
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return d.toISOString();

  // Custom parsing for DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  const parts = String(raw).trim().split(/[-/.]/);
  if (parts.length === 3) {
    // Check if it's YYYY-MM-DD
    if (parts[0].length === 4) {
        return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])).toISOString();
    }
    // Assume DD-MM-YYYY
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1;
    const year = parts[2].length === 2 ? 2000 + parseInt(parts[2]) : parseInt(parts[2]);
    return new Date(year, month, day).toISOString();
  }

  return new Date().toISOString();
};

const MERCHANT_PREDICTIONS: Record<string, string> = {
  "amazon": "shopping",
  "flipkart": "shopping",
  "myntra": "shopping",
  "meesho": "shopping",
  "t-shirt": "shopping",
  "shirt": "shopping",
  "clothing": "shopping",
  "pillow": "shopping",
  "bedsheet": "shopping",
  "uber": "travel",
  "ola": "travel",
  "rapido": "travel",
  "petrol": "travel",
  "shell": "travel",
  "indian oil": "travel",
  "bpcl": "travel",
  "hpcl": "travel",
  "zomato": "food",
  "swiggy": "food",
  "starbucks": "food",
  "mcdonald": "food",
  "kfc": "food",
  "burger": "food",
  "pizza": "food",
  "coffee": "food",
  "tea": "food",
  "drink": "food",
  "beverage": "food",
  "restaurant": "food",
  "dining": "food",
  "bigbasket": "grocery",
  "blinkit": "grocery",
  "zepto": "grocery",
  "dmart": "grocery",
  "reliance": "grocery",
  "milk": "grocery",
  "apollo": "health",
  "pharmacy": "health",
  "hospital": "health",
  "doctor": "health",
  "med": "health",
  "netflix": "fun",
  "spotify": "fun",
  "steam": "fun",
  "playstation": "fun",
  "apple": "fun",
  "google": "fun",
  "movie": "fun",
  "jio": "bills",
  "airtel": "bills",
  "bescom": "bills",
  "recharge": "bills",
  "electricity": "bills",
  "rent": "bills",
  "emi": "bills",
  "loan": "bills",
  "maintenance": "bills",
  "insurance": "bills",
  "salary": "income",
  "interest": "income",
  "dividend": "income"
};

export const predictCategory = (merchant: string): string => {
  const lower = String(merchant || "").toLowerCase().trim();

  // High-priority exact matches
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

export const isDuplicate = (existing: Transaction[], candidate: Partial<Transaction>): boolean => {
    return existing.some(tx =>
        tx.amount === candidate.amount &&
        tx.merchant === candidate.merchant &&
        new Date(tx.timestamp).toDateString() === new Date(candidate.timestamp!).toDateString()
    );
};
