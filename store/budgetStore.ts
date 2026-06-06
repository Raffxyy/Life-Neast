import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { deleteBudgetCloud, fetchBudgets, upsertBudget } from '@/services/budgetService';
import { Budget, BudgetSummary, NewBudgetInput, UpdateBudgetInput } from '@/types/budget';
import { Transaction } from '@/types/finance';
import {
  getBudgetSummary as calculateBudgetSummary,
  getBudgetUsage as calculateBudgetUsage,
  getBudgetsByPeriod as filterBudgetsByPeriod,
  sortBudgets,
} from '@/utils/budget';
import { getUserBudgetsStorageKey } from '@/utils/storageKeys';

type BudgetStore = {
  budgets: Budget[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedBudgetIds: string[];
  addBudget: (budget: NewBudgetInput) => void;
  updateBudget: (id: string, updates: UpdateBudgetInput) => void;
  deleteBudget: (id: string) => void;
  syncBudgetsFromCloud: (userId: string) => Promise<void>;
  syncBudgetsToCloud: (userId: string) => Promise<void>;
  getBudgetsByPeriod: (month: number, year: number) => Budget[];
  getBudgetUsage: (
    category: string,
    month: number,
    year: number,
    transactions: Transaction[]
  ) => ReturnType<typeof calculateBudgetUsage> | null;
  getBudgetSummary: (month: number, year: number, transactions: Transaction[]) => BudgetSummary;
};

let activeBudgetsStorageKey: string | null = null;
let activeBudgetsUserId: string | null = null;

function createBudgetId() {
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
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    String(error.code) === '23505'
  ) {
    return 'Budget untuk kategori dan periode ini sudah ada.';
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const message = String(error.message);

    if (
      message.toLowerCase().includes('duplicate key') ||
      message.toLowerCase().includes('budgets_user_id_category_period_month_period_year')
    ) {
      return 'Budget untuk kategori dan periode ini sudah ada.';
    }

    return message;
  }

  return 'Gagal sync budget ke Supabase.';
}

function getMissingUserMessage() {
  return 'Budget cloud sync gagal: userId aktif tidak tersedia.';
}

function getBudgetTimestamp(budget: Budget) {
  const timestamp = new Date(budget.updatedAt ?? budget.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function normalizeBudget(budget: Budget): Budget {
  return {
    ...budget,
    category: budget.category.trim() || 'Lainnya',
    limitAmount: Math.max(0, Number(budget.limitAmount) || 0),
    periodMonth: Math.max(1, Math.min(12, Number(budget.periodMonth) || 1)),
    periodYear: Math.max(2000, Math.min(2100, Number(budget.periodYear) || new Date().getFullYear())),
    isActive: budget.isActive ?? true,
  };
}

function mergeBudgetPair(currentBudget: Budget, nextBudget: Budget) {
  return getBudgetTimestamp(nextBudget) >= getBudgetTimestamp(currentBudget)
    ? nextBudget
    : currentBudget;
}

function getBudgetIdentityKey(budget: Pick<Budget, 'category' | 'periodMonth' | 'periodYear'>) {
  return `${budget.category.trim().toLowerCase()}::${budget.periodMonth}::${budget.periodYear}`;
}

function dedupeBudgetsByIdentity(budgets: Budget[]) {
  const budgetMap = new Map<string, Budget>();

  for (const budget of budgets) {
    const key = getBudgetIdentityKey(budget);
    const existingBudget = budgetMap.get(key);
    budgetMap.set(key, existingBudget ? mergeBudgetPair(existingBudget, budget) : budget);
  }

  return Array.from(budgetMap.values());
}

function mergeBudgets(
  localBudgets: Budget[],
  cloudBudgets: Budget[],
  pendingDeletedBudgetIds: string[]
) {
  const pendingDeletes = new Set(pendingDeletedBudgetIds);
  const budgetMap = new Map<string, Budget>();

  for (const budget of localBudgets) {
    if (!pendingDeletes.has(budget.id)) {
      budgetMap.set(budget.id, normalizeBudget(budget));
    }
  }

  for (const budget of cloudBudgets) {
    if (pendingDeletes.has(budget.id)) {
      continue;
    }

    const normalizedBudget = normalizeBudget(budget);
    const existingBudget = budgetMap.get(budget.id);
    budgetMap.set(
      budget.id,
      existingBudget ? mergeBudgetPair(existingBudget, normalizedBudget) : normalizedBudget
    );
  }

  return sortBudgets(dedupeBudgetsByIdentity(Array.from(budgetMap.values())));
}

function parseBudgets(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedBudgets = parsed?.state?.budgets ?? parsed?.budgets;
    return Array.isArray(persistedBudgets) ? (persistedBudgets as Budget[]) : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedBudgetIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds = parsed?.state?.pendingDeletedBudgetIds ?? parsed?.pendingDeletedBudgetIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeBudgetsForCloud(budgets: Budget[]) {
  let changed = false;

  const normalizedBudgets = budgets.map((budget) => {
    const normalizedBudget = normalizeBudget(budget);

    if (isUuid(normalizedBudget.id)) {
      return normalizedBudget;
    }

    changed = true;
    return {
      ...normalizedBudget,
      id: createBudgetId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, budgets: normalizedBudgets };
}

function filterCloudSafeDeletedBudgetIds(budgetIds: string[]) {
  const safeIds = budgetIds.filter(isUuid);
  const skippedIds = budgetIds.filter((budgetId) => !isUuid(budgetId));

  if (skippedIds.length > 0) {
    console.warn('[Budget Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistBudgetsState(budgets: Budget[], pendingDeletedBudgetIds: string[]) {
  if (!activeBudgetsStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeBudgetsStorageKey,
    JSON.stringify({
      state: { budgets, pendingDeletedBudgetIds },
      version: 0,
    })
  ).catch(() => undefined);
}

export async function loadBudgetStoreForUser(userId: string) {
  activeBudgetsUserId = userId;
  activeBudgetsStorageKey = getUserBudgetsStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeBudgetsStorageKey);
  const normalizedBudgets = normalizeBudgetsForCloud(parseBudgets(rawValue));
  const pendingDeletedBudgetIds = filterCloudSafeDeletedBudgetIds(parsePendingDeletedBudgetIds(rawValue));

  if (normalizedBudgets.changed) {
    console.warn('[Budget Cloud Sync] normalized legacy budget ids to UUID for cloud sync');
  }

  persistBudgetsState(normalizedBudgets.budgets, pendingDeletedBudgetIds);

  useBudgetStore.setState({
    budgets: normalizedBudgets.budgets,
    pendingDeletedBudgetIds,
    isSyncing: false,
    syncError: null,
  });

  void useBudgetStore
    .getState()
    .syncBudgetsFromCloud(userId)
    .then(() => useBudgetStore.getState().syncBudgetsToCloud(userId));
}

export function clearBudgetStoreRuntime() {
  activeBudgetsUserId = null;
  activeBudgetsStorageKey = null;
  useBudgetStore.setState({
    budgets: [],
    pendingDeletedBudgetIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

export function clearBudgetStore() {
  clearBudgetStoreRuntime();
}

function hasDuplicateBudget(
  budgets: Budget[],
  input: Pick<Budget, 'category' | 'periodMonth' | 'periodYear'>,
  editingId?: string
) {
  const nextKey = getBudgetIdentityKey(input);

  return budgets.some((budget) => budget.id !== editingId && getBudgetIdentityKey(budget) === nextKey);
}

function syncBudgetToCloud(budget: Budget) {
  if (!activeBudgetsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Budget Cloud Sync]', message, { budgetId: budget.id });
    useBudgetStore.setState({ syncError: message });
    return;
  }

  void upsertBudget(activeBudgetsUserId, normalizeBudget(budget))
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Budget Cloud Sync] upsert failed', message);
        useBudgetStore.setState({ syncError: message });
        return;
      }

      useBudgetStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Budget Cloud Sync] upsert threw', message);
      useBudgetStore.setState({ syncError: message });
    });
}

function syncBudgetDeleteToCloud(budgetId: string) {
  if (!isUuid(budgetId)) {
    console.warn('[Budget Cloud Sync] skip delete for legacy non-UUID budgetId', budgetId);
    useBudgetStore.setState((state) => {
      const pendingDeletedBudgetIds = state.pendingDeletedBudgetIds.filter((id) => id !== budgetId);
      persistBudgetsState(state.budgets, pendingDeletedBudgetIds);

      return { pendingDeletedBudgetIds };
    });
    return;
  }

  if (!activeBudgetsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Budget Cloud Sync]', message, { budgetId });
    useBudgetStore.setState({ syncError: message });
    return;
  }

  void deleteBudgetCloud(budgetId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Budget Cloud Sync] delete failed', message);
        useBudgetStore.setState({ syncError: message });
        return;
      }

      useBudgetStore.setState((state) => {
        const pendingDeletedBudgetIds = state.pendingDeletedBudgetIds.filter((id) => id !== budgetId);
        persistBudgetsState(state.budgets, pendingDeletedBudgetIds);

        return {
          pendingDeletedBudgetIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Budget Cloud Sync] delete threw', message);
      useBudgetStore.setState({ syncError: message });
    });
}

export const useBudgetStore = create<BudgetStore>((set, get) => ({
  budgets: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedBudgetIds: [],
  addBudget: (budget) => {
    let budgetToSync: Budget | null = null;

    set((state) => {
      if (hasDuplicateBudget(state.budgets, budget)) {
        return { syncError: 'Budget untuk kategori dan periode ini sudah ada.' };
      }

      budgetToSync = normalizeBudget({
        id: createBudgetId(),
        userId: activeBudgetsUserId ?? '',
        category: budget.category.trim(),
        limitAmount: budget.limitAmount,
        periodMonth: budget.periodMonth,
        periodYear: budget.periodYear,
        isActive: budget.isActive ?? true,
        createdAt: new Date().toISOString(),
      });

      const budgets = sortBudgets([budgetToSync, ...state.budgets]);

      persistBudgetsState(budgets, state.pendingDeletedBudgetIds);
      return { budgets };
    });

    if (budgetToSync) {
      syncBudgetToCloud(budgetToSync);
    }
  },
  updateBudget: (id, updates) => {
    let budgetToSync: Budget | null = null;

    set((state) => {
      const currentBudget = state.budgets.find((budget) => budget.id === id);

      if (
        currentBudget &&
        hasDuplicateBudget(
          state.budgets,
          {
            category: updates.category ?? currentBudget.category,
            periodMonth: updates.periodMonth ?? currentBudget.periodMonth,
            periodYear: updates.periodYear ?? currentBudget.periodYear,
          },
          id
        )
      ) {
        return { syncError: 'Budget untuk kategori dan periode ini sudah ada.' };
      }

      const budgets = sortBudgets(
        state.budgets.map((budget) =>
          budget.id === id
            ? (budgetToSync = normalizeBudget({
                ...budget,
                ...updates,
                category: updates.category?.trim() ?? budget.category,
                updatedAt: new Date().toISOString(),
              }))
            : budget
        )
      );

      persistBudgetsState(budgets, state.pendingDeletedBudgetIds);
      return { budgets };
    });

    if (budgetToSync) {
      syncBudgetToCloud(budgetToSync);
    }
  },
  deleteBudget: (id) => {
    set((state) => {
      const budgets = state.budgets.filter((budget) => budget.id !== id);
      const pendingDeletedBudgetIds = state.pendingDeletedBudgetIds.includes(id)
        ? state.pendingDeletedBudgetIds
        : [...state.pendingDeletedBudgetIds, id];

      persistBudgetsState(budgets, pendingDeletedBudgetIds);
      return { budgets, pendingDeletedBudgetIds };
    });

    syncBudgetDeleteToCloud(id);
  },
  syncBudgetsFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchBudgets(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const budgets = mergeBudgets(state.budgets, data ?? [], state.pendingDeletedBudgetIds);
      persistBudgetsState(budgets, state.pendingDeletedBudgetIds);

      return {
        budgets,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
  },
  syncBudgetsToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedBudgetIds = [...get().pendingDeletedBudgetIds];

      for (const budgetId of pendingDeletedBudgetIds) {
        if (!isUuid(budgetId)) {
          console.warn('[Budget Cloud Sync] skip sync delete for legacy non-UUID budgetId', budgetId);
          continue;
        }

        const { error } = await deleteBudgetCloud(budgetId);

        if (error) {
          throw error;
        }
      }

      const normalizedBudgets = normalizeBudgetsForCloud(get().budgets);
      const budgets = normalizedBudgets.budgets;

      if (normalizedBudgets.changed) {
        const safePendingDeletedBudgetIds = pendingDeletedBudgetIds.filter(isUuid);
        persistBudgetsState(budgets, safePendingDeletedBudgetIds);
        set({ budgets, pendingDeletedBudgetIds: safePendingDeletedBudgetIds });
      }

      for (const budget of budgets) {
        const { error } = await upsertBudget(userId, budget);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistBudgetsState(state.budgets, []);

        return {
          pendingDeletedBudgetIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  getBudgetsByPeriod: (month, year) => filterBudgetsByPeriod(get().budgets, month, year),
  getBudgetUsage: (category, month, year, transactions) => {
    const budget = get()
      .budgets.find(
        (item) =>
          item.isActive &&
          item.periodMonth === month &&
          item.periodYear === year &&
          item.category.trim().toLowerCase() === category.trim().toLowerCase()
      );

    return budget ? calculateBudgetUsage(budget, transactions) : null;
  },
  getBudgetSummary: (month, year, transactions) =>
    calculateBudgetSummary(get().budgets, month, year, transactions),
}));
