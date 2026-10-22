import { Transaction, Category } from "@/state/MoneyStore";

export type TopCategoryResult = {
  id: string;
  name: string;
  color: string;
  emoji: string;
  count: number;
};

export function getTopWidgetCategories(
  transactions: Transaction[] | undefined,
  categories: Category[] | undefined,
  limit: number = 5
): TopCategoryResult[] {
  const allCategories = Array.isArray(categories) ? categories : [];
  if (allCategories.length === 0) {
    return [];
  }

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentTxs = (Array.isArray(transactions) ? transactions : []).filter(
    (tx) => new Date(tx.timestamp).getTime() >= thirtyDaysAgo
  );

  const countMap: Record<string, number> = {};
  recentTxs.forEach((tx: any) => {
    const catId = (tx.categoryId || "").toLowerCase().trim();
    const catName = (tx.category || tx.merchant || "").toLowerCase().trim();
    if (catId) {
      countMap[catId] = (countMap[catId] || 0) + 1;
    }
    if (catName) {
      countMap[catName] = (countMap[catName] || 0) + 1;
    }
  });

  const mapped = allCategories.map((cat, index) => {
    const nameLower = cat.name.toLowerCase().trim();
    const countById = countMap[cat.id] || 0;
    const countByName = countMap[nameLower] || 0;
    const totalCount = Math.max(countById, countByName);
    return {
      cat,
      originalIndex: index,
      count: totalCount,
    };
  });

  mapped.sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return a.originalIndex - b.originalIndex;
  });

  const sliced = mapped.slice(0, limit);

  return sliced.map((item) => ({
    id: item.cat.id,
    name: item.cat.name,
    color: item.cat.color || "#1A73E8",
    emoji: item.cat.emoji || "pricetag",
    count: item.count,
  }));
}
