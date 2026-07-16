import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { parseNotification } from "@/utils/notificationParser";
import { categoryColors, colors } from "@/theme/colors";

const STORAGE_KEY = "moneyos:v1";

export type Category = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  monthlyBudget: number;
};

export type Transaction = {
  id: string;
  amount: number;
  merchant: string;
  reason: string;
  categoryId: string;
  paymentApp: string;
  timestamp: string;
};

export type CategoryBreakdown = Category & {
  amount: number;
  percentage: number;
  previousWeekAmount: number;
};

export type WeeklySpendPoint = {
  day: string;
  amount: number;
};

export type AppSettings = {
  lockEnabled: boolean;
  pin: string;
  biometricEnabled: boolean;
  monthlySalary: number;
  dailyLimit: number;
  privacyMode: boolean;
};

type AddTransactionInput = {
  amount: number;
  merchant: string;
  reason: string;
  categoryId: string;
  paymentApp: string;
};

type UpdateTransactionInput = AddTransactionInput & {
  timestamp?: string;
};

type AddCategoryInput = {
  name: string;
  emoji: string;
  monthlyBudget: number;
};

type MoneyStoreValue = {
  loading: boolean;
  categories: Category[];
  transactions: Transaction[];
  settings: AppSettings;
  locked: boolean;
  resetVersion: number;
  selectedMonth: Date;
  monthLabel: string;
  monthTransactions: Transaction[];
  recentTransactions: Transaction[];
  categoryBreakdown: CategoryBreakdown[];
  weeklySpend: WeeklySpendPoint[];
  totalSpent: number;
  topCategories: CategoryBreakdown[];
  notifications: string[];
  aiInsight: string;
  addTransaction: (input: AddTransactionInput) => void;
  updateTransaction: (id: string, input: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (input: AddCategoryInput) => void;
  updateCategory: (id: string, input: AddCategoryInput) => void;
  deleteCategory: (id: string) => void;
  updateSettings: (input: Partial<AppSettings>) => void;
  lockApp: () => void;
  unlockApp: () => void;
  nextMonth: () => void;
  previousMonth: () => void;
  clearAllData: () => void;
  getCategoryById: (id: string) => Category;
  addTransactionFromNotification: (input: { amount: number; merchant: string; paymentApp: string }) => void;
  simulateNotification: (text: string) => void;
  clearNotifications: () => void;
};

type PersistedState = {
  categories: Category[];
  transactions: Transaction[];
  settings?: AppSettings;
};

const defaultCategories: Category[] = [
  { id: "food", name: "Food", emoji: "🍔", color: categoryColors[1], monthlyBudget: 8500 },
  { id: "grocery", name: "Grocery", emoji: "🧺", color: categoryColors[2], monthlyBudget: 6000 },
  { id: "travel", name: "Travel", emoji: "🚗", color: categoryColors[3], monthlyBudget: 5000 },
  { id: "health", name: "Health", emoji: "💊", color: categoryColors[4], monthlyBudget: 3500 },
  { id: "fun", name: "Fun", emoji: "🎮", color: categoryColors[5], monthlyBudget: 4500 },
  { id: "shopping", name: "Shopping", emoji: "🛍️", color: colors.grayMedium, monthlyBudget: 6500 },
  { id: "bills", name: "Bills", emoji: "⚡", color: categoryColors[0], monthlyBudget: 9000 }
];

const defaultSettings: AppSettings = {
  lockEnabled: false,
  pin: "1234",
  biometricEnabled: false,
  monthlySalary: 50000,
  dailyLimit: 2000,
  privacyMode: false
};

const MoneyStoreContext = createContext<MoneyStoreValue | null>(null);

const isSameMonth = (iso: string | undefined | null, month: Date): boolean => {
  if (!iso) return false;
  const date = new Date(iso);
  if (isNaN(date.getTime())) return false;
  return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
};

const formatMonth = (date: Date): string =>
  date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

const sortNewest = (items: Transaction[] | undefined | null): Transaction[] => {
  if (!items) return [];
  return [...items].sort((left, right) => {
    const leftTime = new Date(left.timestamp).getTime();
    const rightTime = new Date(right.timestamp).getTime();
    if (isNaN(leftTime)) return 1;
    if (isNaN(rightTime)) return -1;
    return rightTime - leftTime;
  });
};

const makeId = (prefix: string): string => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function MoneyStoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [locked, setLocked] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date());
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) {
          return;
        }

        const parsed = JSON.parse(raw) as PersistedState;
        setCategories(parsed.categories && Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : defaultCategories);
        setTransactions(Array.isArray(parsed.transactions) ? parsed.transactions : []);
        if (parsed.settings) {
          const nextSettings = { ...defaultSettings, ...parsed.settings };
          setSettings(nextSettings);
          setLocked(nextSettings.lockEnabled);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }

    const payload: PersistedState = { categories, transactions, settings };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => undefined);
  }, [categories, loading, settings, transactions]);

  const getCategoryById = (id: string): Category =>
    categories.find((category) => category.id === id) ?? {
      id: "uncategorized",
      name: "Other",
      emoji: "•",
      color: colors.textSecondary,
      monthlyBudget: 0
    };

  const monthTransactions = useMemo(
    () => sortNewest(transactions.filter((transaction) => isSameMonth(transaction.timestamp, selectedMonth))),
    [selectedMonth, transactions]
  );

  const totalSpent = useMemo(
    () => monthTransactions.reduce((sum, transaction) => sum + (Number(transaction.amount) || 0), 0),
    [monthTransactions]
  );

  const categoryBreakdown = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const previousWeekStart = new Date(now);
    previousWeekStart.setDate(now.getDate() - 14);

    return categories
      .map((category) => {
        const categoryTransactions = monthTransactions.filter((transaction) => transaction.categoryId === category.id);
        const amount = categoryTransactions.reduce((sum, transaction) => sum + (Number(transaction.amount) || 0), 0);
        const previousWeekAmount = transactions
          .filter((transaction) => {
            const date = new Date(transaction.timestamp);
            return transaction.categoryId === category.id && date >= previousWeekStart && date < weekStart;
          })
          .reduce((sum, transaction) => sum + (Number(transaction.amount) || 0), 0);

        return {
          ...category,
          amount,
          percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
          previousWeekAmount
        };
      })
      .filter((category) => category.amount > 0)
      .sort((left, right) => right.amount - left.amount);
  }, [categories, monthTransactions, totalSpent, transactions]);

  const weeklySpend = useMemo(() => {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const totals = labels.map((day) => ({ day, amount: 0 }));
    const now = new Date();
    const monday = new Date(now);
    const day = monday.getDay();
    const diff = monday.getDate() - day + (day === 0 ? -6 : 1);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);

    transactions.forEach((transaction) => {
      const date = new Date(transaction.timestamp);
      const delta = Math.floor((date.getTime() - monday.getTime()) / 86400000);
      if (delta >= 0 && delta < 7) {
        totals[delta].amount += (Number(transaction.amount) || 0);
      }
    });

    return totals;
  }, [transactions]);

  const topCategories = categoryBreakdown.slice(0, 2);
  const recentTransactions = sortNewest(transactions).slice(0, 5);

  const notifications = useMemo(() => {
    const alerts: string[] = [];

    // Daily limit check
    if (settings.dailyLimit > 0) {
      const today = new Date().toISOString().split("T")[0];
      const todaySpent = transactions
        .filter((tx) => tx.timestamp.startsWith(today))
        .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

      if (todaySpent >= settings.dailyLimit) {
        alerts.push(`You have exceeded your daily limit of ₹${settings.dailyLimit.toLocaleString("en-IN")}!`);
      } else if (todaySpent >= settings.dailyLimit * 0.8) {
        alerts.push(`Careful! You've used 80% of your daily limit.`);
      }
    }

    // Budget alerts
    categoryBreakdown.forEach((category) => {
      if (category.monthlyBudget > 0 && category.amount >= category.monthlyBudget) {
        alerts.push(`${category.name} has crossed this month's budget.`);
      } else if (category.monthlyBudget > 0 && category.amount >= category.monthlyBudget * 0.8) {
        alerts.push(`${category.name} is close to this month's budget.`);
      }
    });

    // Salary/Savings alerts
    if (settings.monthlySalary > 0) {
      if (totalSpent >= settings.monthlySalary) {
        alerts.push("You have spent more than your monthly salary!");
      } else if (totalSpent >= settings.monthlySalary * 0.9) {
        alerts.push("You have spent 90% of your salary.");
      }
    }

    return alerts.filter(alert => !dismissedAlerts.includes(alert));
  }, [categoryBreakdown, settings.monthlySalary, totalSpent, dismissedAlerts]);

  const clearNotifications = () => {
    // We get the current list of alerts and add them to dismissed
    const currentAlerts: string[] = [];

    if (settings.dailyLimit > 0) {
      const today = new Date().toISOString().split("T")[0];
      const todaySpent = transactions
        .filter((tx) => tx.timestamp.startsWith(today))
        .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
      if (todaySpent >= settings.dailyLimit * 0.8) {
        currentAlerts.push(`You have exceeded your daily limit of ₹${settings.dailyLimit.toLocaleString("en-IN")}!`);
        currentAlerts.push(`Careful! You've used 80% of your daily limit.`);
      }
    }

    categoryBreakdown.forEach((category) => {
      if (category.monthlyBudget > 0 && category.amount >= category.monthlyBudget * 0.8) {
        currentAlerts.push(`${category.name} has crossed this month's budget.`);
        currentAlerts.push(`${category.name} is close to this month's budget.`);
      }
    });

    if (settings.monthlySalary > 0) {
      if (totalSpent >= settings.monthlySalary * 0.9) {
        currentAlerts.push("You have spent more than your monthly salary!");
        currentAlerts.push("You have spent 90% of your salary.");
      }
    }

    setDismissedAlerts(prev => [...new Set([...prev, ...currentAlerts])]);
  };

  const aiInsight = useMemo(() => {
    const top = categoryBreakdown[0];
    const savings = settings.monthlySalary - totalSpent;
    const savingsRate = settings.monthlySalary > 0 ? (savings / settings.monthlySalary) * 100 : 0;

    if (!top) {
      return "Add a few spends and MoneyOS will start finding patterns for you.";
    }

    // 1. Subscription Detection
    const merchants = transactions.map(t => t.merchant.toLowerCase());
    const duplicates = merchants.filter((m, index) => merchants.indexOf(m) !== index);
    if (duplicates.length > 0) {
      const sub = duplicates[0];
      return `You have multiple transactions for "${sub.charAt(0).toUpperCase() + sub.slice(1)}". Consider if this is a subscription you still need.`;
    }

    // 2. High Velocity Spending
    const today = new Date().toISOString().split("T")[0];
    const todaySpent = transactions
      .filter((tx) => tx.timestamp.startsWith(today))
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    if (settings.dailyLimit > 0 && todaySpent > settings.dailyLimit * 1.5) {
        return `Intense spending day! You've spent 150% of your daily limit today. Maybe take a "No Spend" day tomorrow?`;
    }

    // 3. Salary based insights
    if (settings.monthlySalary > 0) {
      if (savingsRate < 0) {
        return `Attention: You've spent ₹${Math.abs(savings).toLocaleString("en-IN")} more than your salary. It's time to review your ${top.name} expenses.`;
      }
      if (savingsRate < 15) {
        return `You've spent ${Math.round(100 - savingsRate)}% of your salary. Try to limit ${top.name} spending to boost your savings.`;
      }
      return `Excellent! You've saved ₹${savings.toLocaleString("en-IN")} (${Math.round(savingsRate)}%) of your salary. Keep it up!`;
    }

    return `${top.name} is your top category this month. A small weekly cap there would make the biggest difference.`;
  }, [categoryBreakdown, settings.monthlySalary, totalSpent, transactions, settings.dailyLimit]);

  const addTransaction = (input: AddTransactionInput) => {
    const amount = Number(input.amount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    setTransactions((current) =>
      sortNewest([
        {
          id: makeId("tx"),
          amount,
          merchant: input.merchant,
          reason: input.reason,
          categoryId: input.categoryId,
          paymentApp: input.paymentApp,
          timestamp: new Date().toISOString()
        },
        ...(current || [])
      ])
    );
  };

  const addTransactionFromNotification = (input: { amount: number; merchant: string; paymentApp: string }) => {
    // Auto-categorize based on merchant keywords
    const merchant = input.merchant.toLowerCase();
    let categoryId = categories[0]?.id || "uncategorized";

    if (merchant.includes("zomato") || merchant.includes("swiggy") || merchant.includes("starbucks") || merchant.includes("restaurant") || merchant.includes("food")) {
      categoryId = "food";
    } else if (merchant.includes("amazon") || merchant.includes("flipkart") || merchant.includes("myntra") || merchant.includes("shopping")) {
      categoryId = "shopping";
    } else if (merchant.includes("uber") || merchant.includes("ola") || merchant.includes("petrol") || merchant.includes("fuel") || merchant.includes("travel")) {
      categoryId = "travel";
    } else if (merchant.includes("grocery") || merchant.includes("blinkit") || merchant.includes("zepto") || merchant.includes("bigbasket")) {
      categoryId = "grocery";
    } else if (merchant.includes("bill") || merchant.includes("recharge") || merchant.includes("electricity") || merchant.includes("airtel") || merchant.includes("jio")) {
      categoryId = "bills";
    }

    addTransaction({
      amount: input.amount,
      merchant: input.merchant,
      reason: "Auto-detected payment",
      categoryId,
      paymentApp: input.paymentApp
    });
  };

  const simulateNotification = (text: string) => {
    const parsed = parseNotification(text, "Simulated");
    if (parsed) {
      addTransactionFromNotification(parsed);
    }
  };

  const updateTransaction = (id: string, input: UpdateTransactionInput) => {
    const amount = Number(input.amount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    setTransactions((current) =>
      sortNewest(
        current.map((transaction) =>
          transaction.id === id
            ? {
                ...transaction,
                amount,
                merchant: input.merchant,
                reason: input.reason,
                categoryId: input.categoryId,
                paymentApp: input.paymentApp,
                timestamp: input.timestamp ?? transaction.timestamp
              }
            : transaction
        )
      )
    );
  };

  const deleteTransaction = (id: string) => {
    setTransactions((current) => current.filter((transaction) => transaction.id !== id));
  };

  const addCategory = (input: AddCategoryInput) => {
    const name = input.name.trim();
    if (name.length < 2) {
      return;
    }

    setCategories((current) => [
      ...current,
      {
        id: makeId("cat"),
        name,
        emoji: input.emoji.trim() || "🏷️",
        color: categoryColors[current.length % categoryColors.length],
        monthlyBudget: input.monthlyBudget
      }
    ]);
  };

  const updateCategory = (id: string, input: AddCategoryInput) => {
    const name = input.name.trim();
    if (name.length < 2) {
      return;
    }

    setCategories((current) =>
      current.map((category) =>
        category.id === id
          ? {
              ...category,
              name,
              emoji: input.emoji.trim() || category.emoji,
              monthlyBudget: input.monthlyBudget
            }
          : category
      )
    );
  };

  const deleteCategory = (id: string) => {
    const fallback = categories[0]?.id;
    if (!fallback || fallback === id) {
      return;
    }

    setCategories((current) => current.filter((category) => category.id !== id));
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.categoryId === id ? { ...transaction, categoryId: fallback } : transaction
      )
    );
  };

  const updateSettings = (input: Partial<AppSettings>) => {
    setSettings((current) => ({ ...current, ...input }));
  };

  const lockApp = () => {
    if (settings.lockEnabled) {
      setLocked(true);
    }
  };

  const unlockApp = () => {
    setLocked(false);
  };

  const previousMonth = () => {
    setSelectedMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setSelectedMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));
  };

  const clearAllData = () => {
    const nextCategories = defaultCategories.map((category) => ({ ...category }));
    const nextTransactions: Transaction[] = [];
    setCategories(nextCategories);
    setTransactions(nextTransactions);
    setSettings(defaultSettings);
    setLocked(false);
    setSelectedMonth(new Date());
    setResetVersion((current) => current + 1);
    AsyncStorage.removeItem(STORAGE_KEY)
      .then(() =>
        AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            categories: nextCategories,
            transactions: nextTransactions,
            settings: defaultSettings
          } satisfies PersistedState)
        )
      )
      .catch(() => undefined);
  };

  const value = useMemo<MoneyStoreValue>(
    () => ({
      loading,
      categories,
      transactions,
      settings,
      locked,
      resetVersion,
      selectedMonth,
      monthLabel: formatMonth(selectedMonth),
      monthTransactions,
      recentTransactions,
      categoryBreakdown,
      weeklySpend,
      totalSpent,
      topCategories,
      notifications,
      aiInsight,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      lockApp,
      unlockApp,
      nextMonth,
      previousMonth,
      clearAllData,
      getCategoryById,
      addTransactionFromNotification,
      simulateNotification,
      clearNotifications
    }),
    [
      addTransactionFromNotification,
      aiInsight,
      categories,
      categoryBreakdown,
      clearNotifications,
      loading,
      locked,
      monthTransactions,
      notifications,
      recentTransactions,
      resetVersion,
      selectedMonth,
      settings,
      simulateNotification,
      topCategories,
      totalSpent,
      transactions,
      weeklySpend
    ]
  );

  return <MoneyStoreContext.Provider value={value}>{children}</MoneyStoreContext.Provider>;
}

export function useMoneyStore() {
  const value = useContext(MoneyStoreContext);

  if (!value) {
    throw new Error("useMoneyStore must be used inside MoneyStoreProvider");
  }

  return value;
}
