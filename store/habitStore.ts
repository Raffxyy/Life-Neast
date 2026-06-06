import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { deleteHabitCloud, fetchHabits, upsertHabit } from '@/services/habitService';
import {
  cancelHabitReminder,
  isNotificationScheduled,
  scheduleHabitReminder,
} from '@/services/notificationService';
import { getNotificationSettingsSnapshot } from '@/store/notificationSettingsStore';
import { Habit, NewHabitInput, UpdateHabitInput } from '@/types/habit';
import {
  calculateStreak,
  DAILY_TARGET_DAYS,
  getBestStreak,
  getHabitWeeklyProgress,
  getTodayCompletedCount,
  getTodayProgress,
  isHabitCompletedToday,
  normalizeCompletedDates,
  toDateKey,
} from '@/utils/habit';
import { getUserHabitsStorageKey } from '@/utils/storageKeys';

type HabitStore = {
  habits: Habit[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedHabitIds: string[];
  addHabit: (habit: NewHabitInput) => void;
  updateHabit: (id: string, updates: UpdateHabitInput) => void;
  deleteHabit: (id: string) => void;
  completeHabitToday: (id: string) => void;
  syncHabitsFromCloud: (userId: string) => Promise<void>;
  syncHabitsToCloud: (userId: string) => Promise<void>;
  isHabitCompletedToday: (id: string) => boolean;
  getTodayCompletedCount: () => number;
  getBestStreak: () => number;
  getTodayProgress: () => number;
  getWeeklyProgress: (id: string) => { completed: number; goal: number; days: boolean[] };
};

let activeHabitsStorageKey: string | null = null;
let activeHabitsUserId: string | null = null;

function createHabitId() {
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

  return 'Gagal sync habits ke Supabase.';
}

function getMissingUserMessage() {
  return 'Habits cloud sync gagal: userId aktif tidak tersedia.';
}

function getHabitTimestamp(habit: Habit) {
  const timestamp = new Date(habit.updatedAt ?? habit.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function withNormalizedProgress(habit: Habit): Habit {
  const completedDates = normalizeCompletedDates(habit.completedDates);

  return {
    ...habit,
    completedDates,
    reminderEnabled: habit.reminderEnabled ?? false,
    reminderTime: habit.reminderTime ?? '19:00',
    streak: calculateStreak(completedDates),
  };
}

function didHabitReminderConfigChange(previousHabit: Habit, nextHabit: Habit) {
  return (
    previousHabit.name !== nextHabit.name ||
    previousHabit.reminderEnabled !== nextHabit.reminderEnabled ||
    previousHabit.reminderTime !== nextHabit.reminderTime
  );
}

function mergeHabitPair(currentHabit: Habit, nextHabit: Habit) {
  const winner =
    getHabitTimestamp(nextHabit) >= getHabitTimestamp(currentHabit)
      ? nextHabit
      : currentHabit;
  const completedDates = normalizeCompletedDates([
    ...currentHabit.completedDates,
    ...nextHabit.completedDates,
  ]);

  return {
    ...winner,
    completedDates,
    streak: calculateStreak(completedDates),
  };
}

function mergeHabits(
  localHabits: Habit[],
  cloudHabits: Habit[],
  pendingDeletedHabitIds: string[]
) {
  const pendingDeletes = new Set(pendingDeletedHabitIds);
  const habitMap = new Map<string, Habit>();

  for (const habit of localHabits) {
    if (!pendingDeletes.has(habit.id)) {
      habitMap.set(habit.id, withNormalizedProgress(habit));
    }
  }

  for (const habit of cloudHabits) {
    if (pendingDeletes.has(habit.id)) {
      continue;
    }

    const normalizedHabit = withNormalizedProgress(habit);
    const existingHabit = habitMap.get(habit.id);
    habitMap.set(
      habit.id,
      existingHabit ? mergeHabitPair(existingHabit, normalizedHabit) : normalizedHabit
    );
  }

  return Array.from(habitMap.values()).sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
  );
}

function parseHabits(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedHabits = parsed?.state?.habits ?? parsed?.habits;
    return Array.isArray(persistedHabits) ? (persistedHabits as Habit[]) : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedHabitIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds = parsed?.state?.pendingDeletedHabitIds ?? parsed?.pendingDeletedHabitIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeHabitsForCloud(habits: Habit[]) {
  let changed = false;

  const normalizedHabits = habits.map((habit) => {
    const normalizedHabit = withNormalizedProgress(habit);

    if (isUuid(normalizedHabit.id)) {
      return normalizedHabit;
    }

    changed = true;
    return {
      ...normalizedHabit,
      id: createHabitId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, habits: normalizedHabits };
}

function filterCloudSafeDeletedHabitIds(habitIds: string[]) {
  const safeIds = habitIds.filter(isUuid);
  const skippedIds = habitIds.filter((habitId) => !isUuid(habitId));

  if (skippedIds.length > 0) {
    console.warn('[Habits Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistHabitState(habits: Habit[], pendingDeletedHabitIds: string[]) {
  if (!activeHabitsStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeHabitsStorageKey,
    JSON.stringify({ state: { habits, pendingDeletedHabitIds }, version: 0 })
  ).catch(() => undefined);
}

export async function loadHabitStoreForUser(userId: string) {
  activeHabitsUserId = userId;
  activeHabitsStorageKey = getUserHabitsStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeHabitsStorageKey);
  const parsedHabits = parseHabits(rawValue);
  const normalizedHabits = normalizeHabitsForCloud(parsedHabits);
  const pendingDeletedHabitIds = filterCloudSafeDeletedHabitIds(
    parsePendingDeletedHabitIds(rawValue)
  );

  if (normalizedHabits.changed) {
    console.warn('[Habits Cloud Sync] normalized legacy habit ids to UUID for cloud sync');
  }

  persistHabitState(normalizedHabits.habits, pendingDeletedHabitIds);

  useHabitStore.setState({
    habits: normalizedHabits.habits,
    pendingDeletedHabitIds,
    isSyncing: false,
    syncError: null,
  });
  ensureLoadedHabitReminders(normalizedHabits.habits);

  void useHabitStore
    .getState()
    .syncHabitsFromCloud(userId)
    .then(() => useHabitStore.getState().syncHabitsToCloud(userId));
}

export function clearHabitStoreRuntime() {
  activeHabitsUserId = null;
  activeHabitsStorageKey = null;
  useHabitStore.setState({
    habits: [],
    pendingDeletedHabitIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

function syncHabitToCloud(habit: Habit) {
  if (!activeHabitsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Habits Cloud Sync]', message, { habitId: habit.id });
    useHabitStore.setState({ syncError: message });
    return;
  }

  void upsertHabit(activeHabitsUserId, withNormalizedProgress(habit))
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Habits Cloud Sync] upsert failed', message);
        useHabitStore.setState({ syncError: message });
        return;
      }

      useHabitStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Habits Cloud Sync] upsert threw', message);
      useHabitStore.setState({ syncError: message });
    });
}

function syncHabitDeleteToCloud(habitId: string) {
  if (!isUuid(habitId)) {
    console.warn('[Habits Cloud Sync] skip delete for legacy non-UUID habitId', habitId);
    useHabitStore.setState((state) => {
      const pendingDeletedHabitIds = state.pendingDeletedHabitIds.filter((id) => id !== habitId);
      persistHabitState(state.habits, pendingDeletedHabitIds);

      return { pendingDeletedHabitIds };
    });
    return;
  }

  if (!activeHabitsUserId) {
    const message = getMissingUserMessage();
    console.warn('[Habits Cloud Sync]', message, { habitId });
    useHabitStore.setState({ syncError: message });
    return;
  }

  void deleteHabitCloud(habitId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Habits Cloud Sync] delete failed', message);
        useHabitStore.setState({ syncError: message });
        return;
      }

      useHabitStore.setState((state) => {
        const pendingDeletedHabitIds = state.pendingDeletedHabitIds.filter((id) => id !== habitId);
        persistHabitState(state.habits, pendingDeletedHabitIds);

        return {
          pendingDeletedHabitIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Habits Cloud Sync] delete threw', message);
      useHabitStore.setState({ syncError: message });
    });
}

function updateHabitNotificationId(habitId: string, notificationId: string | undefined) {
  let habitToSync: Habit | null = null;

  useHabitStore.setState((state) => {
    const habits = state.habits.map((habit) =>
      habit.id === habitId
        ? (habitToSync = withNormalizedProgress({
            ...habit,
            reminderEnabled: Boolean(notificationId),
            notificationId,
            updatedAt: new Date().toISOString(),
          }))
        : habit
    );

    persistHabitState(habits, state.pendingDeletedHabitIds);
    return { habits };
  });

  if (habitToSync) {
    syncHabitToCloud(habitToSync);
  }
}

function reconcileHabitReminder(
  habit: Habit,
  previousNotificationId?: string,
  options?: { requestPermission?: boolean; disableOnFailure?: boolean }
) {
  void (async () => {
    if (previousNotificationId) {
      await cancelHabitReminder(previousNotificationId).catch(() => undefined);
    }

    if (!getNotificationSettingsSnapshot().masterEnabled || !habit.reminderEnabled) {
      updateHabitNotificationId(habit.id, undefined);
      return;
    }

    const notificationId = await scheduleHabitReminder(habit, {
      requestPermission: options?.requestPermission,
    }).catch((error) => {
      console.warn('[Habits Reminder] schedule failed', error);
      return null;
    });

    if (notificationId || options?.disableOnFailure !== false) {
      updateHabitNotificationId(habit.id, notificationId ?? undefined);
    }
  })();
}

function ensureLoadedHabitReminders(habits: Habit[]) {
  void (async () => {
    if (!getNotificationSettingsSnapshot().masterEnabled) {
      return;
    }

    for (const habit of habits) {
      if (!habit.reminderEnabled) {
        continue;
      }

      const isScheduled = await isNotificationScheduled(habit.notificationId).catch(() => false);

      if (!isScheduled) {
        reconcileHabitReminder(habit, habit.notificationId, {
          requestPermission: false,
          disableOnFailure: false,
        });
      }
    }
  })();
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  habits: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedHabitIds: [],
  addHabit: (habit) => {
    let habitToSync: Habit | null = null;

    set((state) => {
      habitToSync = {
        id: createHabitId(),
        name: habit.name.trim(),
        description: habit.description?.trim() || undefined,
        icon: habit.icon.trim() || '✅',
        category: habit.category.trim() || 'Personal',
        targetDays: habit.targetDays.length > 0 ? habit.targetDays : DAILY_TARGET_DAYS,
        completedDates: [],
        reminderEnabled: habit.reminderEnabled ?? false,
        reminderTime: habit.reminderTime ?? '19:00',
        streak: 0,
        createdAt: new Date().toISOString(),
      };

      const habits = [habitToSync, ...state.habits];

      persistHabitState(habits, state.pendingDeletedHabitIds);
      return { habits };
    });

    if (habitToSync) {
      const nextHabit = habitToSync as Habit;
      if (nextHabit.reminderEnabled) {
        reconcileHabitReminder(nextHabit);
      } else {
        syncHabitToCloud(nextHabit);
      }
    }
  },
  updateHabit: (id, updates) => {
    let habitToSync: Habit | null = null;
    let previousNotificationId: string | undefined;
    let shouldReconcileReminder = false;

    set((state) => {
      const habits = state.habits.map((habit) =>
        {
          if (habit.id !== id) {
            return habit;
          }

          previousNotificationId = habit.notificationId;
          habitToSync = withNormalizedProgress({
            ...habit,
            ...updates,
            name: updates.name?.trim() ?? habit.name,
            description:
              'description' in updates ? updates.description?.trim() || undefined : habit.description,
            icon: updates.icon?.trim() || habit.icon,
            category: updates.category?.trim() || habit.category,
            targetDays: updates.targetDays?.length ? updates.targetDays : habit.targetDays,
            reminderEnabled: updates.reminderEnabled ?? habit.reminderEnabled,
            reminderTime: updates.reminderTime ?? habit.reminderTime,
            updatedAt: new Date().toISOString(),
          });
          shouldReconcileReminder = didHabitReminderConfigChange(habit, habitToSync);

          if (shouldReconcileReminder) {
            habitToSync.notificationId = undefined;
          }

          return habitToSync;
        });

      persistHabitState(habits, state.pendingDeletedHabitIds);
      return { habits };
    });

    if (habitToSync) {
      if (shouldReconcileReminder) {
        reconcileHabitReminder(habitToSync, previousNotificationId);
      } else {
        syncHabitToCloud(habitToSync);
      }
    }
  },
  deleteHabit: (id) => {
    const deletedHabit = get().habits.find((habit) => habit.id === id);

    set((state) => {
      const habits = state.habits.filter((habit) => habit.id !== id);
      const pendingDeletedHabitIds = state.pendingDeletedHabitIds.includes(id)
        ? state.pendingDeletedHabitIds
        : [...state.pendingDeletedHabitIds, id];

      persistHabitState(habits, pendingDeletedHabitIds);
      return { habits, pendingDeletedHabitIds };
    });

    void cancelHabitReminder(deletedHabit?.notificationId).catch(() => undefined);
    syncHabitDeleteToCloud(id);
  },
  completeHabitToday: (id) => {
    let habitToSync: Habit | null = null;

    set((state) => {
      const today = toDateKey();
      const habits = state.habits.map((habit) => {
        if (habit.id !== id || habit.completedDates.includes(today)) {
          return habit;
        }

        const completedDates = normalizeCompletedDates([...habit.completedDates, today]);

        habitToSync = {
          ...habit,
          completedDates,
          streak: calculateStreak(completedDates),
          updatedAt: new Date().toISOString(),
        };

        return habitToSync;
      });

      persistHabitState(habits, state.pendingDeletedHabitIds);
      return { habits };
    });

    if (habitToSync) {
      syncHabitToCloud(habitToSync);
    }
  },
  syncHabitsFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchHabits(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const habits = mergeHabits(state.habits, data ?? [], state.pendingDeletedHabitIds);
      persistHabitState(habits, state.pendingDeletedHabitIds);

      return {
        habits,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
    ensureLoadedHabitReminders(get().habits);
  },
  syncHabitsToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedHabitIds = [...get().pendingDeletedHabitIds];

      for (const habitId of pendingDeletedHabitIds) {
        if (!isUuid(habitId)) {
          console.warn('[Habits Cloud Sync] skip sync delete for legacy non-UUID habitId', habitId);
          continue;
        }

        const { error } = await deleteHabitCloud(habitId);

        if (error) {
          throw error;
        }
      }

      const normalizedHabits = normalizeHabitsForCloud(get().habits);
      const habits = normalizedHabits.habits;

      if (normalizedHabits.changed) {
        const safePendingDeletedHabitIds = pendingDeletedHabitIds.filter(isUuid);
        persistHabitState(habits, safePendingDeletedHabitIds);
        set({ habits, pendingDeletedHabitIds: safePendingDeletedHabitIds });
      }

      for (const habit of habits) {
        const { error } = await upsertHabit(userId, habit);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistHabitState(state.habits, []);

        return {
          pendingDeletedHabitIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  isHabitCompletedToday: (id) => {
    const habit = get().habits.find((item) => item.id === id);
    return habit ? isHabitCompletedToday(habit) : false;
  },
  getTodayCompletedCount: () => getTodayCompletedCount(get().habits),
  getBestStreak: () => getBestStreak(get().habits),
  getTodayProgress: () => getTodayProgress(get().habits),
  getWeeklyProgress: (id) => {
    const habit = get().habits.find((item) => item.id === id);

    if (!habit) {
      return { completed: 0, goal: 7, days: Array(7).fill(false) };
    }

    return getHabitWeeklyProgress(habit);
  },
}));
