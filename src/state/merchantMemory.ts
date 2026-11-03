import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeMerchantForComparison } from "@/utils/notificationParser";
import { Category } from "@/state/MoneyStore";

const MEMORY_KEY = "pico_merchant_memory_v1";

export type MerchantMemoryEntry = {
  categoryId: string;
  paymentApp?: string;
  count: number;
  lastUsed: string;
};

export type MerchantMemoryMap = Record<string, MerchantMemoryEntry>;

export async function getMerchantMemoryMap(): Promise<MerchantMemoryMap> {
  try {
    const raw = await AsyncStorage.getItem(MEMORY_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function getMerchantMemory(merchant: string): Promise<MerchantMemoryEntry | null> {
  const norm = normalizeMerchantForComparison(merchant);
  if (!norm) return null;
  const map = await getMerchantMemoryMap();
  return map[norm] || null;
}

export async function recordMerchantUsage(
  merchant: string,
  categoryId: string,
  paymentApp?: string
): Promise<MerchantMemoryEntry | null> {
  const norm = normalizeMerchantForComparison(merchant);
  if (!norm || !categoryId) return null;

  try {
    const map = await getMerchantMemoryMap();
    const existing = map[norm];
    const newEntry: MerchantMemoryEntry = {
      categoryId,
      paymentApp: paymentApp || existing?.paymentApp,
      count: (existing?.count || 0) + 1,
      lastUsed: new Date().toISOString(),
    };

    map[norm] = newEntry;
    await AsyncStorage.setItem(MEMORY_KEY, JSON.stringify(map));
    return newEntry;
  } catch {
    return null;
  }
}

export async function removeCategoryFromMemory(categoryId: string): Promise<void> {
  try {
    const map = await getMerchantMemoryMap();
    let changed = false;

    for (const [key, entry] of Object.entries(map)) {
      if (entry.categoryId === categoryId) {
        delete map[key];
        changed = true;
      }
    }

    if (changed) {
      await AsyncStorage.setItem(MEMORY_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore memory cleanup errors
  }
}

const KEYWORD_GROUPS: Record<string, string[]> = {
  food: ["zomato", "swiggy", "starbucks", "mcdonald", "kfc", "burger", "pizza", "coffee", "tea", "drink", "restaurant", "dining", "food"],
  grocery: ["bigbasket", "blinkit", "zepto", "dmart", "reliance", "milk", "grocery", "supermarket"],
  shopping: ["amazon", "flipkart", "myntra", "meesho", "clothing", "shirt", "shopping", "store"],
  travel: ["uber", "ola", "rapido", "petrol", "shell", "fuel", "travel", "flight", "irctc", "metro"],
  health: ["apollo", "pharmacy", "hospital", "doctor", "health", "med"],
  fun: ["netflix", "spotify", "steam", "playstation", "apple", "google", "movie", "cinema"],
  bills: ["jio", "airtel", "bescom", "recharge", "electricity", "rent", "emi", "loan", "maintenance", "insurance", "bill"],
};

export function predictCategoryGroup(merchant: string): string | null {
  const norm = normalizeMerchantForComparison(merchant);
  if (!norm) return null;

  for (const [group, keywords] of Object.entries(KEYWORD_GROUPS)) {
    if (keywords.some((kw) => norm.includes(kw))) {
      return group;
    }
  }

  return null;
}

export function resolveCategoryForMerchant(
  merchant: string,
  categories: Array<{ id: string; name: string; emoji?: string; color?: string; monthlyBudget?: number }>,
  memoryMap: MerchantMemoryMap
): string {
  const norm = normalizeMerchantForComparison(merchant);

  // 1. Merchant Memory lookup
  if (norm && memoryMap[norm]) {
    const memCatId = memoryMap[norm].categoryId;
    if (categories.some((c) => c.id === memCatId)) {
      return memCatId;
    }
  }

  // 2. Keyword rules dynamically mapped to user's actual categories
  const group = predictCategoryGroup(merchant);
  if (group) {
    const groupStem = group.slice(0, 4);
    const matched = categories.find((c) => {
      const cId = c.id.toLowerCase();
      const cName = c.name.toLowerCase();
      return (
        cId === group ||
        cId.includes(group) ||
        cId.includes(groupStem) ||
        cName.includes(group) ||
        cName.includes(groupStem)
      );
    });
    if (matched) return matched.id;
  }

  // 3. Fallback to uncategorized -- never fallback to categories[0]
  const uncategorized = categories.find((c) => c.id === "uncategorized" || c.name.toLowerCase() === "other");
  return uncategorized ? uncategorized.id : "uncategorized";
}
