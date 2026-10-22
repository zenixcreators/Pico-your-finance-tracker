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

class PromiseMutex {
  private queue: Promise<any> = Promise.resolve();
  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(() => task(), () => task());
    this.queue = next.then(() => {}, () => {});
    return next;
  }
}

const memoryMutex = new PromiseMutex();

export async function getMerchantMemoryMap(): Promise<MerchantMemoryMap> {
  return memoryMutex.run(async () => {
    const raw = await AsyncStorage.getItem(MEMORY_KEY);
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  });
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

  return memoryMutex.run(async () => {
    const raw = await AsyncStorage.getItem(MEMORY_KEY);
    const map: MerchantMemoryMap = raw ? JSON.parse(raw) : {};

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
  });
}

export async function removeCategoryFromMemory(categoryId: string): Promise<void> {
  return memoryMutex.run(async () => {
    const raw = await AsyncStorage.getItem(MEMORY_KEY);
    if (!raw) return;
    const map: MerchantMemoryMap = JSON.parse(raw);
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
  });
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
  categories: Category[],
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
    const matched = categories.find(
      (c) =>
        c.id === group ||
        c.name.toLowerCase() === group ||
        c.name.toLowerCase().includes(group)
    );
    if (matched) return matched.id;
  }

  // 3. Fallback to uncategorized
  const uncategorized = categories.find((c) => c.id === "uncategorized" || c.name.toLowerCase() === "other");
  return uncategorized ? uncategorized.id : (categories[0]?.id || "uncategorized");
}
