import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getMerchantMemory,
  recordMerchantUsage,
  removeCategoryFromMemory,
  resolveCategoryForMerchant,
} from "../merchantMemory";
import { Category } from "@/state/MoneyStore";

describe("Phase 4: Merchant Memory & Safe Categorization", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  const categories: Category[] = [
    { id: "food", name: "Food & Dining", emoji: "restaurant", color: "#FF0000", monthlyBudget: 5000 },
    { id: "shopping", name: "Shopping", emoji: "bag-handle", color: "#00FF00", monthlyBudget: 4000 },
    { id: "uncategorized", name: "Other", emoji: "pricetag", color: "#0000FF", monthlyBudget: 0 },
  ];

  test("learns merchant memory on confirmation/edit", async () => {
    await recordMerchantUsage("Zomato", "food", "com.phonepe.app");
    const memory = await getMerchantMemory("Zomato");

    expect(memory).not.toBeNull();
    expect(memory?.categoryId).toBe("food");
    expect(memory?.count).toBe(1);

    await recordMerchantUsage("Zomato", "food", "com.phonepe.app");
    const memory2 = await getMerchantMemory("Zomato");
    expect(memory2?.count).toBe(2);
  });

  test("resolves category in order: Memory -> Keyword -> Uncategorized", async () => {
    // 1. Memory priority
    await recordMerchantUsage("Unknown Shop", "shopping");
    const memoryMap = {
      "unknown shop": { categoryId: "shopping", count: 2, lastUsed: new Date().toISOString() },
    };
    const cat1 = resolveCategoryForMerchant("Unknown Shop", categories, memoryMap);
    expect(cat1).toBe("shopping");

    // 2. Keyword fallback for Zomato -> food
    const cat2 = resolveCategoryForMerchant("Zomato", categories, {});
    expect(cat2).toBe("food");

    // 3. Fallback to uncategorized for obscure merchant
    const cat3 = resolveCategoryForMerchant("Xyz 123", categories, {});
    expect(cat3).toBe("uncategorized");
  });

  test("removes merchant memory entries when category is deleted", async () => {
    await recordMerchantUsage("Swiggy", "food");
    await removeCategoryFromMemory("food");

    const mem = await getMerchantMemory("Swiggy");
    expect(mem).toBeNull();
  });

  test("corrupted JSON in storage returns defaults", async () => {
    await AsyncStorage.setItem("pico:merchantMemory:v1", "INVALID_CORRUPTED_JSON{{{");
    const { getMerchantMemoryMap } = require("../merchantMemory");
    const map = await getMerchantMemoryMap();
    expect(map).toEqual({});
  });

  test("resolveCategoryForMerchant never falls back to the first category", () => {
    // Categories without 'uncategorized' or 'other'
    const customCategories: Category[] = [
      { id: "food", name: "Food & Dining", emoji: "restaurant", color: "#FF0000", monthlyBudget: 5000 },
      { id: "shopping", name: "Shopping", emoji: "bag-handle", color: "#00FF00", monthlyBudget: 4000 },
    ];

    const resolved = resolveCategoryForMerchant("Unknown Obscure Merchant 999", customCategories, {});
    expect(resolved).toBe("uncategorized");
    expect(resolved).not.toBe("food"); // Must NEVER fall back to customCategories[0]
  });
});
