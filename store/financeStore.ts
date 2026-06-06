import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  deleteTransactionCloud,
  fetchTransactions,
  upsertTransaction,
} from '@/services/financeService';
import { NewTransactionInput, Transaction, UpdateTransactionInput } from '@/types/finance';
import { getUserFinanceStorageKey } from '@/utils/storageKeys';

type FinanceStore = {
  transactions: Transaction[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedTransactionIds: string[];
  addTransaction: (transaction: NewTransactionInput) => void;
  updateTransaction: (id: string, updates: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;
  syncTransactionsFromCloud: (userId: string) => Promise<void>;
  syncTransactionsToCloud: (userId: string) => Promise<void>;
  getTotalIncome: () => number;
  getTotalExpense: () => number;
  getBalance: () => number;
  getSortedTransactions: () => Transaction[];
};

let activeFinanceStorageKey: string | null = null;
let activeFinanceUserId: string | null = null;

function createTransactionId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const randomValue = Math.floor(Math.random() * 16);
    const value = character === 'x' ? randomValue : (randomValue & 0x3) | 0x8;
    return value.toString(16);
  });
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }

  return 'Gagal sync finance ke Supabase.';
}

function getMissingUserMessage() {
  return 'Finance cloud sync gagal: userId aktif tidak tersedia.';
}

function getTransactionTimestamp(transaction: Transaction) {
  const timestamp = new Date(transaction.updatedAt ?? transaction.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function mergeTransactionPair(
  currentTransaction: Transaction,
  nextTransaction: Transaction
) {
  return getTransactionTimestamp(nextTransaction) >= getTransactionTimestamp(currentTransaction)
    ? nextTransaction
    : currentTransaction;
}

function mergeTransactions(
  localTransactions: Transaction[],
  cloudTransactions: Transaction[],
  pendingDeletedTransactionIds: string[]
) {
  const pendingDeletes = new Set(pendingDeletedTransactionIds);
  const transactionMap = new Map<string, Transaction>();

  for (const transaction of localTransactions) {
    if (!pendingDeletes.has(transaction.id)) {
      transactionMap.set(transaction.id, transaction);
    }
  }

  for (const transaction of cloudTransactions) {
    if (pendingDeletes.has(transaction.id)) {
      continue;
    }

    const existingTransaction = transactionMap.get(transaction.id);
    transactionMap.set(
      transaction.id,
      existingTransaction
        ? mergeTransactionPair(existingTransaction, transaction)
        : transaction
    );
  }

  return sortTransactions(Array.from(transactionMap.values()));
}

function sortTransactions(transactions: Transaction[]) {
  return [...transactions].sort((a, b) => {
    const aTime = new Date(a.date || a.createdAt).getTime();
    const bTime = new Date(b.date || b.createdAt).getTime();

    if (aTime !== bTime) {
      return bTime - aTime;
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function getIncome(transactions: Transaction[]) {
  return transactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function getExpense(transactions: Transaction[]) {
  return transactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function parseTransactions(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedTransactions = parsed?.state?.transactions ?? parsed?.transactions;
    return Array.isArray(persistedTransactions)
      ? (persistedTransactions as Transaction[])
      : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedTransactionIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds =
      parsed?.state?.pendingDeletedTransactionIds ?? parsed?.pendingDeletedTransactionIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeTransactionsForCloud(transactions: Transaction[]) {
  let changed = false;

  const normalizedTransactions = transactions.map((transaction) => {
    if (isUuid(transaction.id)) {
      return transaction;
    }

    changed = true;
    return {
      ...transaction,
      id: createTransactionId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, transactions: normalizedTransactions };
}

function filterCloudSafeDeletedTransactionIds(transactionIds: string[]) {
  const safeIds = transactionIds.filter(isUuid);
  const skippedIds = transactionIds.filter((transactionId) => !isUuid(transactionId));

  if (skippedIds.length > 0) {
    console.warn('[Finance Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistFinanceState(
  transactions: Transaction[],
  pendingDeletedTransactionIds: string[]
) {
  if (!activeFinanceStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeFinanceStorageKey,
    JSON.stringify({
      state: { transactions, pendingDeletedTransactionIds },
      version: 0,
    })
  ).catch(() => undefined);
}

export async function loadFinanceStoreForUser(userId: string) {
  activeFinanceUserId = userId;
  activeFinanceStorageKey = getUserFinanceStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeFinanceStorageKey);
  const parsedTransactions = parseTransactions(rawValue);
  const normalizedTransactions = normalizeTransactionsForCloud(parsedTransactions);
  const pendingDeletedTransactionIds = filterCloudSafeDeletedTransactionIds(
    parsePendingDeletedTransactionIds(rawValue)
  );

  if (normalizedTransactions.changed) {
    console.warn('[Finance Cloud Sync] normalized legacy transaction ids to UUID for cloud sync');
  }

  persistFinanceState(normalizedTransactions.transactions, pendingDeletedTransactionIds);

  useFinanceStore.setState({
    transactions: normalizedTransactions.transactions,
    pendingDeletedTransactionIds,
    isSyncing: false,
    syncError: null,
  });

  void useFinanceStore
    .getState()
    .syncTransactionsFromCloud(userId)
    .then(() => useFinanceStore.getState().syncTransactionsToCloud(userId));
}

export function clearFinanceStoreRuntime() {
  activeFinanceUserId = null;
  activeFinanceStorageKey = null;
  useFinanceStore.setState({
    transactions: [],
    pendingDeletedTransactionIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

function syncTransactionToCloud(transaction: Transaction) {
  if (!activeFinanceUserId) {
    const message = getMissingUserMessage();
    console.warn('[Finance Cloud Sync]', message, { transactionId: transaction.id });
    useFinanceStore.setState({ syncError: message });
    return;
  }

  void upsertTransaction(activeFinanceUserId, transaction)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Finance Cloud Sync] upsert failed', message);
        useFinanceStore.setState({ syncError: message });
        return;
      }

      useFinanceStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Finance Cloud Sync] upsert threw', message);
      useFinanceStore.setState({ syncError: message });
    });
}

function syncTransactionDeleteToCloud(transactionId: string) {
  if (!isUuid(transactionId)) {
    console.warn('[Finance Cloud Sync] skip delete for legacy non-UUID transactionId', transactionId);
    useFinanceStore.setState((state) => {
      const pendingDeletedTransactionIds = state.pendingDeletedTransactionIds.filter(
        (id) => id !== transactionId
      );
      persistFinanceState(state.transactions, pendingDeletedTransactionIds);

      return { pendingDeletedTransactionIds };
    });
    return;
  }

  if (!activeFinanceUserId) {
    const message = getMissingUserMessage();
    console.warn('[Finance Cloud Sync]', message, { transactionId });
    useFinanceStore.setState({ syncError: message });
    return;
  }

  void deleteTransactionCloud(transactionId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Finance Cloud Sync] delete failed', message);
        useFinanceStore.setState({ syncError: message });
        return;
      }

      useFinanceStore.setState((state) => {
        const pendingDeletedTransactionIds = state.pendingDeletedTransactionIds.filter(
          (id) => id !== transactionId
        );
        persistFinanceState(state.transactions, pendingDeletedTransactionIds);

        return {
          pendingDeletedTransactionIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Finance Cloud Sync] delete threw', message);
      useFinanceStore.setState({ syncError: message });
    });
}

export const useFinanceStore = create<FinanceStore>((set, get) => ({
  transactions: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedTransactionIds: [],
  addTransaction: (transaction) => {
    let transactionToSync: Transaction | null = null;

    set((state) => {
      transactionToSync = {
        id: createTransactionId(),
        title: transaction.title.trim(),
        amount: transaction.amount,
        type: transaction.type,
        category: transaction.category.trim() || 'Lainnya',
        note: transaction.note?.trim() || undefined,
        date: transaction.date,
        createdAt: new Date().toISOString(),
      };

      const transactions = [
        transactionToSync,
        ...state.transactions,
      ];

      persistFinanceState(transactions, state.pendingDeletedTransactionIds);
      return { transactions };
    });

    if (transactionToSync) {
      syncTransactionToCloud(transactionToSync);
    }
  },
  updateTransaction: (id, updates) => {
    let transactionToSync: Transaction | null = null;

    set((state) => {
      const transactions = state.transactions.map((transaction) =>
        transaction.id === id
          ? (transactionToSync = {
              ...transaction,
              ...updates,
              title: updates.title?.trim() ?? transaction.title,
              category: updates.category?.trim() || transaction.category,
              note: updates.note?.trim() || undefined,
              updatedAt: new Date().toISOString(),
            })
          : transaction
      );

      persistFinanceState(transactions, state.pendingDeletedTransactionIds);
      return { transactions };
    });

    if (transactionToSync) {
      syncTransactionToCloud(transactionToSync);
    }
  },
  deleteTransaction: (id) => {
    set((state) => {
      const transactions = state.transactions.filter((transaction) => transaction.id !== id);
      const pendingDeletedTransactionIds = state.pendingDeletedTransactionIds.includes(id)
        ? state.pendingDeletedTransactionIds
        : [...state.pendingDeletedTransactionIds, id];

      persistFinanceState(transactions, pendingDeletedTransactionIds);
      return { pendingDeletedTransactionIds, transactions };
    });

    syncTransactionDeleteToCloud(id);
  },
  syncTransactionsFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchTransactions(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const transactions = mergeTransactions(
        state.transactions,
        data ?? [],
        state.pendingDeletedTransactionIds
      );
      persistFinanceState(transactions, state.pendingDeletedTransactionIds);

      return {
        transactions,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
  },
  syncTransactionsToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedTransactionIds = [...get().pendingDeletedTransactionIds];

      for (const transactionId of pendingDeletedTransactionIds) {
        if (!isUuid(transactionId)) {
          console.warn(
            '[Finance Cloud Sync] skip sync delete for legacy non-UUID transactionId',
            transactionId
          );
          continue;
        }

        const { error } = await deleteTransactionCloud(transactionId);

        if (error) {
          throw error;
        }
      }

      const normalizedTransactions = normalizeTransactionsForCloud(get().transactions);
      const transactions = normalizedTransactions.transactions;

      if (normalizedTransactions.changed) {
        const safePendingDeletedTransactionIds = pendingDeletedTransactionIds.filter(isUuid);
        persistFinanceState(transactions, safePendingDeletedTransactionIds);
        set({
          transactions,
          pendingDeletedTransactionIds: safePendingDeletedTransactionIds,
        });
      }

      for (const transaction of transactions) {
        const { error } = await upsertTransaction(userId, transaction);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistFinanceState(state.transactions, []);

        return {
          pendingDeletedTransactionIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  getTotalIncome: () => getIncome(get().transactions),
  getTotalExpense: () => getExpense(get().transactions),
  getBalance: () => getIncome(get().transactions) - getExpense(get().transactions),
  getSortedTransactions: () => sortTransactions(get().transactions),
}));
