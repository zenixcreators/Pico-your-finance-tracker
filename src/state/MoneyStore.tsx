import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { getAutoCategoryId, getNotificationSourceType, isDuplicateParsedTransaction, parseNotification } from "@/utils/notificationParser";
import { processNotification } from "@/utils/processNotification";
import { buildSharedProcessDeps } from "@/services/processNotificationDeps";
import { transactionRepository, Transaction, TransactionStatus } from "@/state/transactionRepository";
import { removeCategoryFromMemory } from "@/state/merchantMemory";
import { migratePlaintextPinFromStorage } from "@/utils/security";
import { categoryColors, colors } from "@/theme/colors";
import { clearTodayWidgetData, pushTodayWidgetUpdate } from "@/services/todayWidgetSync";
import { Alert, AppState, DeviceEventEmitter, Linking, NativeModules, Platform } from "react-native";
import * as Haptics from "expo-haptics";

const STORAGE_KEY = "pico:v1";

export { Transaction, TransactionStatus } from "@/state/transactionRepository";

export type Category = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  monthlyBudget: number;
};

export type ImportSession = {
  id: string;
  timestamp: string;
  fileName: string;
  transactionCount: number;
  sourceType: "CSV" | "Excel" | "Text" | "Image Scan";
};

export type CategoryBreakdown = Category & {
  amount: number;
  percentage: number;
  previousWeekAmount: number;
};

export type WeeklySpendPoint = {
  day: string;
  fullDate: string;
  amount: number;
  transactions: number;
};

export type AppSettings = {
  userName: string;
  currency: string;
  hasOnboarded: boolean;
  lockEnabled: boolean;
  pin?: string;
  biometricEnabled: boolean;
  monthlyBudget: number;
  monthlySalary?: number;
  dailyLimit: number;
  privacyMode: boolean;
  autoAddTrustedMerchants: boolean;
  recentIcons: string[];
  favoriteIcons: string[];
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
  status?: TransactionStatus;
  updatedAt?: string;
  refundedAmount?: number;
};

type AddCategoryInput = {
  name: string;
  emoji: string;
  monthlyBudget: number;
  color?: string;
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
  todaySpent: number;
  totalSpent: number;
  topCategories: CategoryBreakdown[];
  notifications: string[];
  aiInsight: string;
  importSessions: ImportSession[];
  addTransaction: (input: AddTransactionInput) => void;
  importTransactions: (transactions: Transaction[], session: ImportSession) => void;
  undoImportSession: (sessionId: string) => void;
  updateTransaction: (id: string, input: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;
  deleteDiscardedTransactions: () => Promise<void>;
  addCategory: (input: AddCategoryInput) => void;
  updateCategory: (id: string, input: AddCategoryInput) => void;
  deleteCategory: (id: string) => void;
  updateSettings: (input: Partial<AppSettings>) => void;
  toggleFavoriteIcon: (icon: string) => void;
  addRecentIcon: (icon: string) => void;
  lockApp: () => void;
  unlockApp: () => void;
  nextMonth: () => void;
  previousMonth: () => void;
  goToCurrentMonth: () => void;
  clearAllData: () => void;
  getCategoryById: (id: string) => Category;
  addTransactionFromNotification: (input: { amount: number; merchant: string; paymentApp: string }) => void;
  simulateNotification: (text: string) => void;
  clearNotifications: () => void;
  requestPermissions: () => Promise<boolean>;
  checkNotificationPermission: () => Promise<"authorized" | "denied" | "unknown">;
};

type PersistedState = {
  categories: Category[];
  transactions: Transaction[];
  settings?: AppSettings;
  importSessions?: ImportSession[];
};

const defaultCategories: Category[] = [
  { id: "food", name: "Food", emoji: "restaurant", color: categoryColors[0], monthlyBudget: 8500 },
  { id: "grocery", name: "Grocery", emoji: "cart", color: categoryColors[4], monthlyBudget: 6000 },
  { id: "travel", name: "Travel", emoji: "car", color: categoryColors[1], monthlyBudget: 5000 },
  { id: "health", name: "Health", emoji: "medkit", color: categoryColors[3], monthlyBudget: 3500 },
  { id: "fun", name: "Fun", emoji: "game-controller", color: categoryColors[5], monthlyBudget: 4500 },
  { id: "shopping", name: "Shopping", emoji: "bag-handle", color: categoryColors[2], monthlyBudget: 6500 },
  { id: "bills", name: "Bills", emoji: "flash", color: categoryColors[6], monthlyBudget: 9000 },
  { id: "uncategorized", name: "Other", emoji: "pricetag", color: categoryColors[7], monthlyBudget: 0 }
];

const emojiToIconMap: Record<string, string> = {
  "🍔": "restaurant",
  "🧺": "cart",
  "🚗": "car",
  "💊": "medkit",
  "🎮": "game-controller",
  "🛍️": "bag-handle",
  "⚡": "flash",
  "•": "pricetag",
  "🏦": "business",
  "🏠": "home",
  "💧": "water",
  "📶": "wifi",
  "🛡️": "shield-checkmark",
  "💰": "cash",
  "⛽": "speedometer",
  "🚕": "car-sport",
  "🚇": "subway",
  "✈️": "airplane",
  "🚲": "bicycle",
  "🚂": "train",
  "☕": "cafe",
  "🛒": "basket",
  "🧼": "flask",
  "💈": "cut",
  "🧹": "brush",
  "🛠️": "construct",
  "🪴": "leaf",
  "🛌": "bed",
  "🎬": "film",
  "🎟️": "ticket",
  "🎧": "headset",
  "🎨": "color-palette",
  "🧩": "extension-puzzle",
  "👟": "walk"
};

const migrateIcon = (icon: string): string => {
  const trimmed = icon.trim();
  return emojiToIconMap[trimmed] || trimmed;
};

const defaultSettings: AppSettings = {
  userName: "",
  currency: "₹",
  hasOnboarded: false,
  lockEnabled: false,
  biometricEnabled: false,
  monthlyBudget: 50000,
  dailyLimit: 2000,
  privacyMode: false,
  autoAddTrustedMerchants: false,
  recentIcons: [],
  favoriteIcons: []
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
const legacyCategoryColors = new Set(["#050505", "#242424", "#3D3D3D", "#5A5A5A", "#777777", "#949494"]);

const refreshCategoryColors = (items: Category[]): Category[] =>
  items.map((category, index) => {
    const defaultCat = defaultCategories.find((d) => d.id === category.id);
    if (defaultCat) {
      return { ...category, color: defaultCat.color };
    }
    return {
      ...category,
      color: !category.color || legacyCategoryColors.has(category.color)
        ? categoryColors[index % categoryColors.length]
        : category.color
    };
  });

export function MoneyStoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [hasShownPermissions, setHasShownPermissions] = useState(false);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [importSessions, setImportSessions] = useState<ImportSession[]>([]);
  const [locked, setLocked] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date());
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const categoriesRef = useRef(categories);
  const transactionsRef = useRef(transactions);
  const settingsRef = useRef(settings);
  const sessionsRef = useRef(importSessions);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    sessionsRef.current = importSessions;
  }, [importSessions]);

  useEffect(() => {
    const unsubscribe = transactionRepository.subscribe((newTxs) => {
      setTransactions(newTxs as Transaction[]);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("pico:transactionAdded", (newTx: Transaction) => {
      if (!newTx || !newTx.id) return;
      if (Platform.OS === "android") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });

    return () => {
      sub.remove();
    };
  }, []);

  // Sync Today Widget whenever transactions, settings, or lock status changes
  useEffect(() => {
    if (!loading) {
      pushTodayWidgetUpdate(transactions, settings, locked);
    }
  }, [transactions, settings, locked, loading]);

  // Prompt permission ONLY ONCE using persistent storage key
  useEffect(() => {
    if (loading || Platform.OS !== 'android') return;

    const PROMPT_KEY = "pico:hasPromptedPermission:v1";
    AsyncStorage.getItem(PROMPT_KEY).then((prompted) => {
      if (!prompted) {
        AsyncStorage.setItem(PROMPT_KEY, "true").catch(() => undefined);
        Alert.alert(
          "Auto-Detection",
          "Enable notification access to automatically track bank spends as they happen.",
          [
            { text: "Later", style: "cancel" },
            { text: "Enable Now", onPress: () => requestPermissions() }
          ]
        );
      }
    }).catch(() => undefined);
  }, [loading]);

  const applyPersistedState = useCallback((raw: string | null, shouldApplyLock: boolean) => {
    if (!raw) return;

    try {
        const parsed = JSON.parse(raw) as PersistedState;
        if (!parsed) return;

        // Migrate legacy emojis to vector icons
        const rawCategories = (parsed.categories || []).map(cat => ({
          ...cat,
          emoji: cat?.emoji ? migrateIcon(cat.emoji) : "pricetag"
        }));

        // Only use defaults if storage is totally empty
        const nextCategories = rawCategories.length > 0
          ? refreshCategoryColors(rawCategories)
          : defaultCategories;

        const nextSettings = parsed.settings ? { ...defaultSettings, ...parsed.settings } : settingsRef.current;
        const nextSessions = Array.isArray(parsed.importSessions) ? parsed.importSessions : [];

        if (nextSettings.pin) {
          migratePlaintextPinFromStorage().catch(() => undefined);
          delete (nextSettings as any).pin;
        }

        if (typeof (nextSettings as any).monthlySalary === "number") {
          if (!nextSettings.monthlyBudget || nextSettings.monthlyBudget === 0) {
            nextSettings.monthlyBudget = (nextSettings as any).monthlySalary;
          }
          delete (nextSettings as any).monthlySalary;
        }

        if (JSON.stringify(nextCategories) !== JSON.stringify(categoriesRef.current)) {
          setCategories(nextCategories);
        }

        if (parsed.settings && JSON.stringify(nextSettings) !== JSON.stringify(settingsRef.current)) {
          setSettings(nextSettings);
        }

        if (JSON.stringify(nextSessions) !== JSON.stringify(sessionsRef.current)) {
            setImportSessions(nextSessions);
        }

        if (shouldApplyLock && parsed.settings) {
          setLocked(nextSettings.lockEnabled);
        }
    } catch (e) {
        console.warn("Restore failed", e);
    }
  }, []);

  const syncFromStorage = useCallback(async () => {
    try {
      const repoTxs = await transactionRepository.getAll();
      setTransactions(repoTxs as Transaction[]);
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      applyPersistedState(raw, false);
    } catch (error) {
      console.warn("Failed to sync Pico storage", error);
    }
  }, [applyPersistedState]);

  useEffect(() => {
    let mounted = true;

    async function initStore() {
      await transactionRepository.ensureMigrated();
      const repoTxs = await transactionRepository.getAll();
      if (mounted) {
        setTransactions(repoTxs as Transaction[]);
      }

      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (mounted && raw) {
        applyPersistedState(raw, true);
      }

      if (mounted) {
        setLoading(false);
      }
    }

    initStore();

    return () => {
      mounted = false;
    };
  }, [applyPersistedState]);

  useEffect(() => {
    if (loading) {
      return undefined;
    }

    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncFromStorage();
      } else if (state === "background" || state === "inactive") {
        if (settingsRef.current.lockEnabled) {
          setLocked(true);
        }
      }
    });

    return () => {
      appStateSubscription.remove();
    };
  }, [loading, syncFromStorage]);

  useEffect(() => {
    if (loading) {
      return;
    }

    const payload = { categories, settings, importSessions };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => undefined);
  }, [categories, loading, settings, importSessions]);

  const getCategoryById = (id: string): Category =>
    categories.find((category) => category.id === id) ?? {
      id: "uncategorized",
      name: "Other",
      emoji: "pricetag",
      color: colors.textSecondary,
      monthlyBudget: 0
    };

  const confirmedTransactions = useMemo(
    () => transactions.filter((t) => t.status === "confirmed" || !t.status),
    [transactions]
  );

  const monthTransactions = useMemo(
    () => sortNewest(confirmedTransactions.filter((transaction) => isSameMonth(transaction.timestamp, selectedMonth))),
    [selectedMonth, confirmedTransactions]
  );

  const totalSpent = useMemo(
    () =>
      monthTransactions.reduce(
        (sum, transaction) =>
          sum + Math.max(0, (Number(transaction.amount) || 0) - (Number(transaction.refundedAmount) || 0)),
        0
      ),
    [monthTransactions]
  );

  const todaySpent = useMemo(() => {
    const now = new Date();
    return confirmedTransactions
      .filter((t) => {
        const d = new Date(t.timestamp);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      })
      .reduce(
        (sum, t) => sum + Math.max(0, (Number(t.amount) || 0) - (Number(t.refundedAmount) || 0)),
        0
      );
  }, [confirmedTransactions]);

  const categoryBreakdown = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const previousWeekStart = new Date(now);
    previousWeekStart.setDate(now.getDate() - 14);

    return categories
      .map((category) => {
        const categoryTransactions = monthTransactions.filter((transaction) => transaction.categoryId === category.id);
        const amount = categoryTransactions.reduce(
          (sum, transaction) =>
            sum + Math.max(0, (Number(transaction.amount) || 0) - (Number(transaction.refundedAmount) || 0)),
          0
        );
        const previousWeekAmount = confirmedTransactions
          .filter((transaction) => {
            const date = new Date(transaction.timestamp);
            return transaction.categoryId === category.id && date >= previousWeekStart && date < weekStart;
          })
          .reduce(
            (sum, transaction) =>
              sum + Math.max(0, (Number(transaction.amount) || 0) - (Number(transaction.refundedAmount) || 0)),
            0
          );

        return {
          ...category,
          amount,
          percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
          previousWeekAmount
        };
      })
      .filter((category) => category.amount > 0)
      .sort((left, right) => right.amount - left.amount);
  }, [categories, monthTransactions, totalSpent, confirmedTransactions]);

  const weeklySpend = useMemo(() => {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const now = new Date();
    const isCurrentMonth = selectedMonth.getMonth() === now.getMonth() &&
                          selectedMonth.getFullYear() === now.getFullYear();

    let anchor: Date;

    if (isCurrentMonth) {
      anchor = new Date();
    } else {
      // Find the latest transaction in this historical month
      const monthTxs = confirmedTransactions.filter(t => {
        const d = new Date(t.timestamp);
        return d.getMonth() === selectedMonth.getMonth() &&
               d.getFullYear() === selectedMonth.getFullYear();
      });

      if (monthTxs.length > 0) {
        // Sort by timestamp descending to anchor on the most recent active week of that month
        const latestTx = [...monthTxs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
        anchor = new Date(latestTx.timestamp);
      } else {
        // Fallback to last day of selected month if month is completely empty
        anchor = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
      }
    }

    anchor.setHours(0, 0, 0, 0);

    const dayOfWeek = anchor.getDay(); // 0 is Sun, 1 is Mon...
    const diff = anchor.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);

    const monday = new Date(anchor);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);

    return labels.map((label, index) => {
      const targetDay = new Date(monday);
      targetDay.setDate(monday.getDate() + index);
      const nextDay = new Date(targetDay);
      nextDay.setDate(targetDay.getDate() + 1);

      // Filter transactions strictly within this 24-hour window
      const dayTxs = confirmedTransactions.filter(t => {
        const tDate = new Date(t.timestamp);
        return tDate >= targetDay && tDate < nextDay;
      });

      const daySum = dayTxs.reduce(
        (sum, t) => sum + Math.max(0, (Number(t.amount) || 0) - (Number(t.refundedAmount) || 0)),
        0
      );

      return {
        day: label,
        fullDate: targetDay.toISOString().split('T')[0],
        amount: daySum,
        transactions: dayTxs.length
      };
    });
  }, [confirmedTransactions, selectedMonth]);

  const topCategories = categoryBreakdown.slice(0, 2);
  const recentTransactions = sortNewest(confirmedTransactions).slice(0, 5);

  const notifications = useMemo(() => {
    const alerts: string[] = [];

    // Daily limit check
    if (settings.dailyLimit > 0) {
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

    // Monthly budget alerts
    if (settings.monthlyBudget > 0) {
      if (totalSpent >= settings.monthlyBudget) {
        alerts.push("You have spent more than your monthly budget!");
      } else if (totalSpent >= settings.monthlyBudget * 0.9) {
        alerts.push("You have spent 90% of your monthly budget.");
      }
    }

    return alerts.filter(alert => !dismissedAlerts.includes(alert));
  }, [categoryBreakdown, settings.monthlyBudget, totalSpent, dismissedAlerts, transactions, settings.dailyLimit]);

  const clearNotifications = () => {
    setDismissedAlerts(prev => [...new Set([...prev, ...notifications])]);
  };

  const checkNotificationPermission = useCallback(async (): Promise<"authorized" | "denied" | "unknown"> => {
    if (Platform.OS !== "android") return "authorized";
    const RNAndroidNotificationListener = NativeModules.RNAndroidNotificationListener;
    if (typeof RNAndroidNotificationListener?.getPermissionStatus === "function") {
      try {
        const status = await RNAndroidNotificationListener.getPermissionStatus();
        return (status as "authorized" | "denied" | "unknown") || "unknown";
      } catch (e) {
        console.warn("Failed to get permission status:", e);
        return "unknown";
      }
    }
    return "unknown";
  }, []);

  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== "android") return true;

    try {
      const RNAndroidNotificationListener = NativeModules.RNAndroidNotificationListener;
      if (typeof RNAndroidNotificationListener?.requestPermission === "function") {
        RNAndroidNotificationListener.requestPermission();
      } else {
        Linking.sendIntent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
      }

      const status = await checkNotificationPermission();
      return status === "authorized";
    } catch (err) {
      console.warn("Permission request error:", err);
      return false;
    }
  };

  const aiInsight = useMemo(() => {
    const top = categoryBreakdown[0];
    const budgetRemaining = settings.monthlyBudget - totalSpent;
    const budgetPercent = settings.monthlyBudget > 0 ? (totalSpent / settings.monthlyBudget) * 100 : 0;

    if (!top) {
      return "Add a few spends and Pico will start finding patterns for you.";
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
      .filter((tx) => tx.timestamp && tx.timestamp.includes(today))
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    if (settings.dailyLimit > 0 && todaySpent > settings.dailyLimit * 1.5) {
        return `Intense spending day! You've spent 150% of your daily limit today. Maybe take a "No Spend" day tomorrow?`;
    }

    // 3. Budget based insights
    if (settings.monthlyBudget > 0) {
      if (budgetPercent > 100) {
        return `Attention: You've spent ₹${Math.abs(budgetRemaining).toLocaleString("en-IN")} over your monthly budget. It's time to review your ${top.name} expenses.`;
      }
      if (budgetPercent > 80) {
        return `You've used ${Math.round(budgetPercent)}% of your monthly budget. Try to limit ${top.name} spending for the rest of the month.`;
      }
      return `On track! You have ₹${budgetRemaining.toLocaleString("en-IN")} remaining in your monthly budget.`;
    }

    return `${top.name} is your top category this month. A small weekly cap there would make the biggest difference.`;
  }, [categoryBreakdown, settings.monthlyBudget, totalSpent, transactions, settings.dailyLimit]);

  const addTransaction = (input: AddTransactionInput & { timestamp?: string }) => {
    const amount = Number(input.amount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    const now = new Date().toISOString();
    const newTx: Transaction = {
      id: makeId("tx"),
      amount,
      merchant: input.merchant,
      reason: input.reason,
      categoryId: input.categoryId,
      paymentApp: input.paymentApp,
      timestamp: input.timestamp || now,
      status: "confirmed",
      updatedAt: now,
    };

    transactionRepository.upsert(newTx);
  };

  const importTransactions = (newTransactions: Transaction[], session: ImportSession) => {
    setImportSessions((prev) => [session, ...prev]);
    const repoTxs: Transaction[] = newTransactions.map((tx) => ({
      ...tx,
      status: tx.status || "confirmed",
      updatedAt: tx.updatedAt || tx.timestamp || new Date().toISOString(),
    }));
    transactionRepository.bulkUpsert(repoTxs);
  };

  const undoImportSession = (sessionId: string) => {
    const matching = transactionsRef.current.filter((tx) => tx.importSessionId === sessionId);
    for (const tx of matching) {
      transactionRepository.remove(tx.id);
    }
    setImportSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const addTransactionFromNotification = (input: { amount: number; merchant: string; paymentApp: string }) => {
    const amount = Number(input.amount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    const merchant = input.merchant.trim() || "Payment";
    const parsed = {
      amount,
      merchant,
      paymentApp: input.paymentApp,
      sourceType: getNotificationSourceType(input.paymentApp),
      merchantConfidence: merchant === "Payment" || merchant === "Bank Debit" || merchant === "UPI Payment" ? "low" as const : "medium" as const,
      confidence: 0.5,
    };

    if (isDuplicateParsedTransaction(transactionsRef.current, parsed)) {
      return;
    }

    const categoryId = getAutoCategoryId(parsed.merchant);

    addTransaction({
      amount: parsed.amount,
      merchant: parsed.merchant,
      reason: "Auto-detected payment",
      categoryId,
      paymentApp: parsed.paymentApp
    });

    if (Platform.OS === 'android') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const simulateNotification = (text: string) => {
    const deps = buildSharedProcessDeps("SimulatedProcess");
    processNotification(deps, {
      app: "Simulated",
      packageName: "com.pico.simulated",
      text,
      postTime: Date.now(),
    }).catch((e) => console.warn("Simulated notification error:", e));
  };

  const updateTransaction = (id: string, input: UpdateTransactionInput) => {
    const amount = Number(input.amount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    const existing = transactionsRef.current.find((t) => t.id === id);
    if (!existing) return;

    let timestampStr = existing.timestamp;
    if (input.timestamp) {
      timestampStr = typeof input.timestamp === "string"
        ? input.timestamp
        : ((input.timestamp as any) instanceof Date ? (input.timestamp as Date).toISOString() : String(input.timestamp));
    }

    const updatedTx: Transaction = {
      ...existing,
      amount,
      merchant: input.merchant,
      reason: input.reason || existing.reason,
      categoryId: input.categoryId,
      paymentApp: input.paymentApp,
      timestamp: timestampStr,
      status: input.status || existing.status || "confirmed",
      refundedAmount: typeof input.refundedAmount === "number" ? input.refundedAmount : existing.refundedAmount,
      updatedAt: new Date().toISOString(),
    };

    transactionRepository.upsert(updatedTx);
  };

  const deleteTransaction = (id: string) => {
    transactionRepository.remove(id);
  };

  const deleteDiscardedTransactions = async () => {
    await transactionRepository.removeAllDiscarded();
    const updated = await transactionRepository.getAll();
    setTransactions(updated);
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
        emoji: migrateIcon(input.emoji.trim() || "pricetag"),
        color: input.color || categoryColors[current.length % categoryColors.length],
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
              emoji: migrateIcon(input.emoji.trim() || category.emoji),
              color: input.color || category.color || categoryColors[0],
              monthlyBudget: input.monthlyBudget
            }
          : category
      )
    );
  };

  const deleteCategory = (id: string) => {
    const fallback = categories.find((category) => category.id !== id)?.id || "uncategorized";

    const affected = transactionsRef.current.filter((t) => t.categoryId === id);
    const performDelete = () => {
      removeCategoryFromMemory(id).catch(() => undefined);
      setCategories((current) => current.filter((category) => category.id !== id));
      for (const tx of affected) {
        transactionRepository.upsert({
          ...tx,
          categoryId: fallback,
          status: tx.status || "confirmed",
          updatedAt: new Date().toISOString(),
        });
      }
    };

    if (affected.length > 0) {
      Alert.alert(
        "Delete Category",
        `Deleting this category will reassign ${affected.length} expense${affected.length === 1 ? "" : "s"} to "Other". Continue?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: performDelete },
        ]
      );
    } else {
      performDelete();
    }
  };

  const updateSettings = (input: Partial<AppSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...input };
      if (input.lockEnabled === false) {
        next.biometricEnabled = false;
      }
      return next;
    });
  };

  const toggleFavoriteIcon = (icon: string) => {
    setSettings((current) => {
      const favorites = Array.isArray(current.favoriteIcons) ? current.favoriteIcons : [];
      const isFavorite = favorites.includes(icon);
      const nextFavorites = isFavorite
        ? favorites.filter((i) => i !== icon)
        : [...favorites, icon];
      return { ...current, favoriteIcons: nextFavorites };
    });
  };

  const addRecentIcon = (icon: string) => {
    setSettings((current) => {
      const recents = Array.isArray(current.recentIcons) ? current.recentIcons : [];
      const nextRecents = [icon, ...recents.filter((i) => i !== icon)].slice(0, 10);
      return { ...current, recentIcons: nextRecents };
    });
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

  const goToCurrentMonth = () => {
    const now = new Date();
    setSelectedMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  const clearAllData = () => {
    clearTodayWidgetData();
    const nextCategories = defaultCategories.map((category) => ({ ...category }));
    setCategories(nextCategories);
    setSettings(defaultSettings);
    setImportSessions([]);
    setLocked(false);
    setSelectedMonth(new Date());
    setResetVersion((current) => current + 1);

    transactionRepository.getAll().then((txs) => {
      for (const tx of txs) {
        transactionRepository.remove(tx.id);
      }
    });

    AsyncStorage.removeItem(STORAGE_KEY)
      .then(() =>
        AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            categories: nextCategories,
            settings: defaultSettings
          })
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
      todaySpent,
      totalSpent,
      topCategories,
      notifications,
      aiInsight,
      importSessions,
      addTransaction,
      importTransactions,
      undoImportSession,
      updateTransaction,
      deleteTransaction,
      deleteDiscardedTransactions,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      toggleFavoriteIcon,
      addRecentIcon,
      lockApp,
      unlockApp,
      nextMonth,
      previousMonth,
      goToCurrentMonth,
      clearAllData,
      getCategoryById,
      addTransactionFromNotification,
      simulateNotification,
      clearNotifications,
      requestPermissions,
      checkNotificationPermission
    }),
    [
      addTransactionFromNotification,
      aiInsight,
      categories,
      categoryBreakdown,
      checkNotificationPermission,
      clearNotifications,
      loading,
      locked,
      monthTransactions,
      notifications,
      recentTransactions,
      requestPermissions,
      resetVersion,
      selectedMonth,
      settings,
      simulateNotification,
      topCategories,
      totalSpent,
      transactions,
      importSessions,
      updateSettings,
      toggleFavoriteIcon,
      addRecentIcon,
      weeklySpend,
      todaySpent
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
