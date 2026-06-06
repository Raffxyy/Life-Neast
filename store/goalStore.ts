import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { deleteGoalCloud, fetchGoals, upsertGoal } from '@/services/goalService';
import {
  cancelGoalReminder,
  isNotificationScheduled,
  scheduleGoalReminder,
} from '@/services/notificationService';
import { getNotificationSettingsSnapshot } from '@/store/notificationSettingsStore';
import { Goal, NewGoalInput, UpdateGoalInput } from '@/types/goal';
import { getGoalStatusFromProgress, sortGoals } from '@/utils/goal';
import { getUserGoalsStorageKey } from '@/utils/storageKeys';

type GoalStore = {
  goals: Goal[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedGoalIds: string[];
  addGoal: (goal: NewGoalInput) => void;
  updateGoal: (id: string, updates: UpdateGoalInput) => void;
  updateGoalProgress: (id: string, currentValue: number) => void;
  completeGoal: (id: string) => void;
  archiveGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  syncGoalsFromCloud: (userId: string) => Promise<void>;
  syncGoalsToCloud: (userId: string) => Promise<void>;
  getActiveGoals: () => Goal[];
  getCompletedGoals: () => Goal[];
  getSortedGoals: () => Goal[];
};

let activeGoalsStorageKey: string | null = null;
let activeGoalsUserId: string | null = null;

function createGoalId() {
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

  return 'Gagal sync goals ke Supabase.';
}

function getMissingUserMessage() {
  return 'Goals cloud sync gagal: userId aktif tidak tersedia.';
}

function getGoalTimestamp(goal: Goal) {
  const timestamp = new Date(goal.updatedAt ?? goal.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function normalizeGoalStatus(goal: Goal): Goal {
  const targetValue = Math.max(0, Number(goal.targetValue) || 0);
  const currentValue = Math.max(0, Number(goal.currentValue) || 0);
  const normalizedGoal = {
    ...goal,
    type: 'money' as const,
    targetValue,
    currentValue: Math.min(currentValue, targetValue),
    reminderEnabled: goal.reminderEnabled ?? false,
    reminderFrequency: goal.reminderFrequency ?? 'weekly',
    reminderDay: goal.reminderDay ?? 5,
    reminderDate: goal.reminderDate ?? 1,
    reminderTime: goal.reminderTime ?? '19:00',
  };

  return {
    ...normalizedGoal,
    status: getGoalStatusFromProgress(normalizedGoal),
  };
}

function mergeGoalPair(currentGoal: Goal, nextGoal: Goal) {
  return getGoalTimestamp(nextGoal) >= getGoalTimestamp(currentGoal) ? nextGoal : currentGoal;
}

function didGoalReminderConfigChange(previousGoal: Goal, nextGoal: Goal) {
  return (
    previousGoal.title !== nextGoal.title ||
    previousGoal.status !== nextGoal.status ||
    previousGoal.reminderEnabled !== nextGoal.reminderEnabled ||
    previousGoal.reminderFrequency !== nextGoal.reminderFrequency ||
    previousGoal.reminderDay !== nextGoal.reminderDay ||
    previousGoal.reminderDate !== nextGoal.reminderDate ||
    previousGoal.reminderTime !== nextGoal.reminderTime
  );
}

function mergeGoals(localGoals: Goal[], cloudGoals: Goal[], pendingDeletedGoalIds: string[]) {
  const pendingDeletes = new Set(pendingDeletedGoalIds);
  const goalMap = new Map<string, Goal>();

  for (const goal of localGoals) {
    if (!pendingDeletes.has(goal.id)) {
      goalMap.set(goal.id, normalizeGoalStatus(goal));
    }
  }

  for (const goal of cloudGoals) {
    if (pendingDeletes.has(goal.id)) {
      continue;
    }

    const existingGoal = goalMap.get(goal.id);
    goalMap.set(
      goal.id,
      existingGoal ? mergeGoalPair(existingGoal, normalizeGoalStatus(goal)) : normalizeGoalStatus(goal)
    );
  }

  return sortGoals(Array.from(goalMap.values()));
}

function parseGoals(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedGoals = parsed?.state?.goals ?? parsed?.goals;
    return Array.isArray(persistedGoals) ? (persistedGoals as Goal[]) : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedGoalIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds = parsed?.state?.pendingDeletedGoalIds ?? parsed?.pendingDeletedGoalIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeGoalsForCloud(goals: Goal[]) {
  let changed = false;

  const normalizedGoals = goals.map((goal) => {
    const normalizedGoal = normalizeGoalStatus(goal);

    if (isUuid(normalizedGoal.id)) {
      return normalizedGoal;
    }

    changed = true;
    return {
      ...normalizedGoal,
      id: createGoalId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, goals: normalizedGoals };
}

function filterCloudSafeDeletedGoalIds(goalIds: string[]) {
  const safeIds = goalIds.filter(isUuid);
  const skippedIds = goalIds.filter((goalId) => !isUuid(goalId));

  if (skippedIds.length > 0) {
    console.warn('[Goals Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistGoalsState(goals: Goal[], pendingDeletedGoalIds: string[]) {
  if (!activeGoalsStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeGoalsStorageKey,
    JSON.stringify({
      state: { goals, pendingDeletedGoalIds },
      version: 0,
    })
  ).catch(() => undefined);
}

export async function loadGoalStoreForUser(userId: string) {
  activeGoalsUserId = userId;
  activeGoalsStorageKey = getUserGoalsStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeGoalsStorageKey);
  const parsedGoals = parseGoals(rawValue);
  const normalizedGoals = normalizeGoalsForCloud(parsedGoals);
  const pendingDeletedGoalIds = filterCloudSafeDeletedGoalIds(parsePendingDeletedGoalIds(rawValue));

  if (normalizedGoals.changed) {
    console.warn('[Goals Cloud Sync] normalized legacy goal ids to UUID for cloud sync');
  }

  persistGoalsState(normalizedGoals.goals, pendingDeletedGoalIds);

  useGoalStore.setState({
    goals: normalizedGoals.goals,
    pendingDeletedGoalIds,
    isSyncing: false,
    syncError: null,
  });
  ensureLoadedGoalReminders(normalizedGoals.goals);

  void useGoalStore
    .getState()
    .syncGoalsFromCloud(userId)
    .then(() => useGoalStore.getState().syncGoalsToCloud(userId));
}

export function clearGoalStoreRuntime() {
  activeGoalsUserId = null;
  activeGoalsStorageKey = null;
  useGoalStore.setState({
    goals: [],
    pendingDeletedGoalIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

function syncGoalToCloud(goal: Goal) {
  if (!activeGoalsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Goals Cloud Sync]', message, { goalId: goal.id });
    useGoalStore.setState({ syncError: message });
    return;
  }

  void upsertGoal(activeGoalsUserId, normalizeGoalStatus(goal))
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Goals Cloud Sync] upsert failed', message);
        useGoalStore.setState({ syncError: message });
        return;
      }

      useGoalStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Goals Cloud Sync] upsert threw', message);
      useGoalStore.setState({ syncError: message });
    });
}

function syncGoalDeleteToCloud(goalId: string) {
  if (!isUuid(goalId)) {
    console.warn('[Goals Cloud Sync] skip delete for legacy non-UUID goalId', goalId);
    useGoalStore.setState((state) => {
      const pendingDeletedGoalIds = state.pendingDeletedGoalIds.filter((id) => id !== goalId);
      persistGoalsState(state.goals, pendingDeletedGoalIds);

      return { pendingDeletedGoalIds };
    });
    return;
  }

  if (!activeGoalsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Goals Cloud Sync]', message, { goalId });
    useGoalStore.setState({ syncError: message });
    return;
  }

  void deleteGoalCloud(goalId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Goals Cloud Sync] delete failed', message);
        useGoalStore.setState({ syncError: message });
        return;
      }

      useGoalStore.setState((state) => {
        const pendingDeletedGoalIds = state.pendingDeletedGoalIds.filter((id) => id !== goalId);
        persistGoalsState(state.goals, pendingDeletedGoalIds);

        return {
          pendingDeletedGoalIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Goals Cloud Sync] delete threw', message);
      useGoalStore.setState({ syncError: message });
    });
}

function updateGoalNotificationId(goalId: string, notificationId: string | undefined) {
  let goalToSync: Goal | null = null;

  useGoalStore.setState((state) => {
    const goals = sortGoals(
      state.goals.map((goal) =>
        goal.id === goalId
          ? (goalToSync = normalizeGoalStatus({
              ...goal,
              reminderEnabled: Boolean(notificationId),
              notificationId,
              updatedAt: new Date().toISOString(),
            }))
          : goal
      )
    );

    persistGoalsState(goals, state.pendingDeletedGoalIds);
    return { goals };
  });

  if (goalToSync) {
    syncGoalToCloud(goalToSync);
  }
}

function reconcileGoalReminder(
  goal: Goal,
  previousNotificationId?: string,
  options?: { requestPermission?: boolean; disableOnFailure?: boolean }
) {
  void (async () => {
    if (previousNotificationId) {
      await cancelGoalReminder(previousNotificationId).catch(() => undefined);
    }

    if (
      !getNotificationSettingsSnapshot().masterEnabled ||
      !goal.reminderEnabled ||
      goal.status !== 'active'
    ) {
      updateGoalNotificationId(goal.id, undefined);
      return;
    }

    const notificationId = await scheduleGoalReminder(goal, {
      requestPermission: options?.requestPermission,
    }).catch((error) => {
      console.warn('[Goals Reminder] schedule failed', error);
      return null;
    });

    if (notificationId || options?.disableOnFailure !== false) {
      updateGoalNotificationId(goal.id, notificationId ?? undefined);
    }
  })();
}

function ensureLoadedGoalReminders(goals: Goal[]) {
  void (async () => {
    if (!getNotificationSettingsSnapshot().masterEnabled) {
      return;
    }

    for (const goal of goals) {
      if (!goal.reminderEnabled || goal.status !== 'active') {
        continue;
      }

      const isScheduled = await isNotificationScheduled(goal.notificationId).catch(() => false);

      if (!isScheduled) {
        reconcileGoalReminder(goal, goal.notificationId, {
          requestPermission: false,
          disableOnFailure: false,
        });
      }
    }
  })();
}

export const useGoalStore = create<GoalStore>((set, get) => ({
  goals: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedGoalIds: [],
  addGoal: (goal) => {
    let goalToSync: Goal | null = null;

    set((state) => {
      goalToSync = normalizeGoalStatus({
        id: createGoalId(),
        title: goal.title.trim(),
        description: goal.description?.trim() || undefined,
        category: goal.category.trim() || 'Personal',
        type: 'money',
        targetValue: goal.targetValue,
        currentValue: 0,
        deadline: goal.deadline,
        status: 'active',
        reminderEnabled: goal.reminderEnabled ?? false,
        reminderFrequency: goal.reminderFrequency ?? 'weekly',
        reminderDay: goal.reminderDay ?? 5,
        reminderDate: goal.reminderDate ?? 1,
        reminderTime: goal.reminderTime ?? '19:00',
        createdAt: new Date().toISOString(),
      });

      const goals = sortGoals([goalToSync, ...state.goals]);

      persistGoalsState(goals, state.pendingDeletedGoalIds);
      return { goals };
    });

    if (goalToSync) {
      const nextGoal = goalToSync as Goal;
      if (nextGoal.reminderEnabled) {
        reconcileGoalReminder(nextGoal);
      } else {
        syncGoalToCloud(nextGoal);
      }
    }
  },
  updateGoal: (id, updates) => {
    let goalToSync: Goal | null = null;
    let previousNotificationId: string | undefined;
    let shouldReconcileReminder = false;

    set((state) => {
      const goals = sortGoals(
        state.goals.map((goal) => {
          if (goal.id !== id) {
            return goal;
          }

          previousNotificationId = goal.notificationId;
          goalToSync = normalizeGoalStatus({
                ...goal,
                ...updates,
                type: 'money',
                title: updates.title?.trim() ?? goal.title,
                description:
                  'description' in updates ? updates.description?.trim() || undefined : goal.description,
                category: updates.category?.trim() || goal.category,
                updatedAt: new Date().toISOString(),
              });

          shouldReconcileReminder = didGoalReminderConfigChange(goal, goalToSync);

          if (shouldReconcileReminder) {
            goalToSync.notificationId = undefined;
          }

          return goalToSync;
        })
      );

      persistGoalsState(goals, state.pendingDeletedGoalIds);
      return { goals };
    });

    if (goalToSync) {
      if (shouldReconcileReminder) {
        reconcileGoalReminder(goalToSync, previousNotificationId);
      } else {
        syncGoalToCloud(goalToSync);
      }
    }
  },
  updateGoalProgress: (id, currentValue) => {
    get().updateGoal(id, { currentValue: Math.max(0, currentValue) });
  },
  completeGoal: (id) => {
    const goal = get().goals.find((item) => item.id === id);

    if (!goal) {
      return;
    }

    get().updateGoal(id, { currentValue: goal.targetValue, status: 'completed' });
  },
  archiveGoal: (id) => {
    get().updateGoal(id, { status: 'archived' });
  },
  deleteGoal: (id) => {
    const deletedGoal = get().goals.find((goal) => goal.id === id);

    set((state) => {
      const goals = state.goals.filter((goal) => goal.id !== id);
      const pendingDeletedGoalIds = state.pendingDeletedGoalIds.includes(id)
        ? state.pendingDeletedGoalIds
        : [...state.pendingDeletedGoalIds, id];

      persistGoalsState(goals, pendingDeletedGoalIds);
      return { goals, pendingDeletedGoalIds };
    });

    void cancelGoalReminder(deletedGoal?.notificationId).catch(() => undefined);
    syncGoalDeleteToCloud(id);
  },
  syncGoalsFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchGoals(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const goals = mergeGoals(state.goals, data ?? [], state.pendingDeletedGoalIds);
      persistGoalsState(goals, state.pendingDeletedGoalIds);

      return {
        goals,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
    ensureLoadedGoalReminders(get().goals);
  },
  syncGoalsToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedGoalIds = [...get().pendingDeletedGoalIds];

      for (const goalId of pendingDeletedGoalIds) {
        if (!isUuid(goalId)) {
          console.warn('[Goals Cloud Sync] skip sync delete for legacy non-UUID goalId', goalId);
          continue;
        }

        const { error } = await deleteGoalCloud(goalId);

        if (error) {
          throw error;
        }
      }

      const normalizedGoals = normalizeGoalsForCloud(get().goals);
      const goals = normalizedGoals.goals;

      if (normalizedGoals.changed) {
        const safePendingDeletedGoalIds = pendingDeletedGoalIds.filter(isUuid);
        persistGoalsState(goals, safePendingDeletedGoalIds);
        set({ goals, pendingDeletedGoalIds: safePendingDeletedGoalIds });
      }

      for (const goal of goals) {
        const { error } = await upsertGoal(userId, goal);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistGoalsState(state.goals, []);

        return {
          pendingDeletedGoalIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  getActiveGoals: () => sortGoals(get().goals.filter((goal) => goal.status === 'active')),
  getCompletedGoals: () => get().goals.filter((goal) => goal.status === 'completed'),
  getSortedGoals: () => sortGoals(get().goals),
}));
