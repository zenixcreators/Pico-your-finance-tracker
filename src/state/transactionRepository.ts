import AsyncStorage from "@react-native-async-storage/async-storage";
import { migratePlaintextPinFromStorage, scrubExistingBackups } from "@/utils/security";

export type TransactionStatus = "pending" | "confirmed" | "discarded" | "needs_review" | "dismissed";

export type Transaction = {
  id: string;
  amount: number;
  merchant: string;
  reason: string;
  categoryId: string;
  paymentApp: string;
  timestamp: string;
  source?: string;
  importSessionId?: string;
  status: TransactionStatus;
  reasons?: string[];
  deliveryKey?: string;
  utr?: string;
  sourcePackage?: string;
  confidence?: number;
  reviewReason?: string;
  possibleDuplicateOf?: string;
  rawHash?: string;
  refundedAmount?: number;
  appliedRefundHashes?: string[];
  parsedSource?: string;
  createdAt?: string;
  resolvedAt?: string;
  discardedAt?: string;
  updatedAt: string;
};

export type TransactionListener = (transactions: Transaction[]) => void;

export interface ITransactionRepository {
  ensureMigrated(): Promise<void>;
  getAll(): Promise<Transaction[]>;
  upsert(tx: Transaction): Promise<Transaction>;
  remove(id: string): Promise<void>;
  removeAllDiscarded(): Promise<void>;
  bulkUpsert(txs: Transaction[]): Promise<Transaction[]>;
  ingest(
    deliveryKey: string,
    builder: (existingTxs?: Transaction[]) => Promise<Transaction | null>
  ): Promise<Transaction | null>;
  mutateStatus(
    id: string,
    nextStatus: TransactionStatus,
    callerSource: "notification" | "ui"
  ): Promise<Transaction | null>;
  subscribe(listener: TransactionListener): () => void;
}

const LEGACY_STORAGE_KEY = "pico:v1";
const TX_STORAGE_KEY = "pico:tx:v2";
const MIGRATED_KEY = "pico:tx:v2:migrated";

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch (e) {
    console.error("Storage JSON parse error:", e);
    return fallback;
  }
}

export function normalizeStatus(status: any): TransactionStatus {
  if (status === "confirmed") return "confirmed";
  if (status === "discarded" || status === "dismissed") return "discarded";
  return "pending";
}

export function validateStatusTransition(
  current: TransactionStatus,
  next: TransactionStatus,
  callerSource: "notification" | "ui"
): boolean {
  const normCurrent = normalizeStatus(current);
  const normNext = normalizeStatus(next);

  if (normCurrent === normNext) return true; // Idempotent no-op

  if (normCurrent === "pending") {
    return normNext === "confirmed" || normNext === "discarded" || normNext === "pending";
  }

  if (normCurrent === "discarded") {
    return normNext === "pending"; // Restore within 7 days
  }

  if (normCurrent === "confirmed") {
    if (callerSource === "notification") return false; // Disallowed from notification
    return normNext === "discarded"; // Allowed from App UI
  }

  return false;
}

export function filterConfirmedSpending(list: Transaction[]): Transaction[] {
  return list.filter((t) => normalizeStatus(t.status) === "confirmed");
}

export function calculatePendingTotal(list: Transaction[]): number {
  return list
    .filter((t) => normalizeStatus(t.status) === "pending")
    .reduce(
      (sum, t) => sum + Math.max(0, (Number(t.amount) || 0) - (Number(t.refundedAmount) || 0)),
      0
    );
}

export function purgeOldDiscarded(list: Transaction[], nowMs: number = Date.now()): Transaction[] {
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  return list.filter((t) => {
    if (normalizeStatus(t.status) !== "discarded") return true;
    const discardTime = t.discardedAt ? new Date(t.discardedAt).getTime() : new Date(t.updatedAt).getTime();
    if (isNaN(discardTime)) return true;
    return nowMs - discardTime <= SEVEN_DAYS_MS;
  });
}

class PromiseMutex {
  private queue: Promise<any> = Promise.resolve();

  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(
      () => task(),
      () => task()
    );
    this.queue = next.then(
      () => {},
      () => {}
    );
    return next;
  }
}

class TransactionRepositoryImpl implements ITransactionRepository {
  private mutex = new PromiseMutex();
  private listeners = new Set<TransactionListener>();

  async ensureMigrated(): Promise<void> {
    const isMigrated = await AsyncStorage.getItem(MIGRATED_KEY);
    if (isMigrated === "true") {
      return;
    }

    return this.mutex.run(async () => {
      const doubleCheck = await AsyncStorage.getItem(MIGRATED_KEY);
      if (doubleCheck === "true") return;

      await migratePlaintextPinFromStorage().catch(() => undefined);

      const rawLegacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawLegacy) {
        try {
          const parsed = safeJsonParse(rawLegacy, {} as any);

          const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
          await AsyncStorage.setItem(`${LEGACY_STORAGE_KEY}:backup:${timestamp}`, JSON.stringify(parsed)).catch(() => undefined);

          if (parsed && Array.isArray(parsed.transactions)) {
            const rawV2 = await AsyncStorage.getItem(TX_STORAGE_KEY);
            const existingV2: Transaction[] = safeJsonParse(rawV2, []);
            const existingIds = new Set(existingV2.map((t) => t.id));

            const migratedLegacy: Transaction[] = parsed.transactions.map((t: any) => ({
              id: t.id || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              amount: Number(t.amount) || 0,
              merchant: t.merchant || "Payment",
              reason: t.reason || "Migrated log",
              categoryId: t.categoryId || "uncategorized",
              paymentApp: t.paymentApp || "Cash",
              timestamp: t.timestamp || new Date().toISOString(),
              source: t.source,
              importSessionId: t.importSessionId,
              status: normalizeStatus(t.status || "confirmed"),
              reasons: Array.isArray(t.reasons) ? t.reasons : [],
              confidence: typeof t.confidence === "number" ? t.confidence : 1.0,
              reviewReason: t.reviewReason,
              possibleDuplicateOf: t.possibleDuplicateOf,
              rawHash: t.rawHash,
              refundedAmount: Number(t.refundedAmount) || 0,
              parsedSource: t.parsedSource,
              createdAt: t.createdAt || t.timestamp || new Date().toISOString(),
              updatedAt: t.updatedAt || t.timestamp || new Date().toISOString(),
            }));

            const merged = [...existingV2];
            for (const tx of migratedLegacy) {
              if (!existingIds.has(tx.id)) {
                merged.push(tx);
                existingIds.add(tx.id);
              }
            }

            await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(merged));

            delete parsed.transactions;
            await AsyncStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(parsed));
          }
        } catch (e) {
          console.error("Failed to migrate legacy transactions:", e);
        }
      }

      await AsyncStorage.setItem(MIGRATED_KEY, "true");
      scrubExistingBackups().catch(() => undefined);
    });
  }

  async getAll(): Promise<Transaction[]> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      const list: Transaction[] = safeJsonParse(raw, []);
      const purged = purgeOldDiscarded(list);

      if (purged.length !== list.length) {
        await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(purged));
      }

      return purged.map((t) => ({
        ...t,
        status: normalizeStatus(t.status),
      }));
    });
  }

  async upsert(tx: Transaction): Promise<Transaction> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      const list: Transaction[] = safeJsonParse(raw, []);
      const index = list.findIndex((t) => t.id === tx.id);

      const timestampIso = typeof tx.timestamp === "string"
        ? tx.timestamp
        : (tx.timestamp && (tx.timestamp as any) instanceof Date ? (tx.timestamp as any).toISOString() : new Date().toISOString());

      const updatedTx: Transaction = {
        ...tx,
        status: normalizeStatus(tx.status),
        timestamp: timestampIso,
        createdAt: tx.createdAt || timestampIso,
        updatedAt: new Date().toISOString(),
      };

      if (index >= 0) {
        list[index] = updatedTx;
      } else {
        list.unshift(updatedTx);
      }

      list.sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime();
        const timeB = new Date(b.timestamp).getTime();
        return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
      });

      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(list));
      this.notify(list);
      return updatedTx;
    });
  }

  async ingest(
    deliveryKey: string,
    builder: (existingTxs?: Transaction[]) => Promise<Transaction | null>
  ): Promise<Transaction | null> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      const list: Transaction[] = safeJsonParse(raw, []);

      // Check deliveryKey or UTR primary identity match
      const existing = list.find(
        (t) => (deliveryKey && t.deliveryKey === deliveryKey)
      );

      if (existing) {
        return existing; // Idempotent no-op
      }

      const normalizedList = list.map((t) => ({
        ...t,
        status: normalizeStatus(t.status),
      }));

      const created = await builder(normalizedList);
      if (!created) return null;

      const updatedCreated: Transaction = {
        ...created,
        deliveryKey: deliveryKey || created.deliveryKey,
        status: normalizeStatus(created.status),
        createdAt: created.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      list.unshift(updatedCreated);
      list.sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime();
        const timeB = new Date(b.timestamp).getTime();
        return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
      });

      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(list));
      this.notify(list);
      return updatedCreated;
    });
  }

  async mutateStatus(
    id: string,
    nextStatus: TransactionStatus,
    callerSource: "notification" | "ui"
  ): Promise<Transaction | null> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      const list: Transaction[] = safeJsonParse(raw, []);
      const index = list.findIndex((t) => t.id === id);

      if (index < 0) return null;

      const current = list[index];
      const normCurrent = normalizeStatus(current.status);
      const normNext = normalizeStatus(nextStatus);

      if (!validateStatusTransition(normCurrent, normNext, callerSource)) {
        return null;
      }

      const now = new Date().toISOString();
      const updated: Transaction = {
        ...current,
        status: normNext,
        resolvedAt: normNext === "confirmed" ? now : current.resolvedAt,
        discardedAt: normNext === "discarded" ? now : current.discardedAt,
        updatedAt: now,
      };

      list[index] = updated;
      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(list));
      this.notify(list);
      return updated;
    });
  }

  async remove(id: string): Promise<void> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      if (!raw) return;
      const list: Transaction[] = safeJsonParse(raw, []);
      const filtered = list.filter((t) => t.id !== id);
      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(filtered));
      this.notify(filtered);
    });
  }

  async removeAllDiscarded(): Promise<void> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      if (!raw) return;
      const list: Transaction[] = safeJsonParse(raw, []);
      const filtered = list.filter((t) => normalizeStatus(t.status) !== "discarded");
      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(filtered));
      this.notify(filtered);
    });
  }

  async bulkUpsert(txs: Transaction[]): Promise<Transaction[]> {
    return this.mutex.run(async () => {
      const raw = await AsyncStorage.getItem(TX_STORAGE_KEY);
      const list: Transaction[] = safeJsonParse(raw, []);
      const map = new Map<string, Transaction>();

      for (const item of list) {
        map.set(item.id, item);
      }

      const now = new Date().toISOString();
      const updatedTxs: Transaction[] = [];

      for (const tx of txs) {
        const item: Transaction = {
          ...tx,
          status: normalizeStatus(tx.status),
          updatedAt: now,
        };
        map.set(tx.id, item);
        updatedTxs.push(item);
      }

      const newList = Array.from(map.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      await AsyncStorage.setItem(TX_STORAGE_KEY, JSON.stringify(newList));
      this.notify(newList);
      return updatedTxs;
    });
  }

  subscribe(listener: TransactionListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(transactions: Transaction[]) {
    for (const listener of Array.from(this.listeners)) {
      try {
        listener(transactions);
      } catch (e) {
        console.error("Transaction listener error:", e);
      }
    }
  }
}

export const transactionRepository: ITransactionRepository = new TransactionRepositoryImpl();
