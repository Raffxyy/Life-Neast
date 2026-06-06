import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { deleteTaskCloud, fetchTasks, upsertTask } from '@/services/taskService';
import {
  cancelTaskReminder,
  isNotificationScheduled,
  scheduleTaskReminder,
} from '@/services/notificationService';
import { getNotificationSettingsSnapshot } from '@/store/notificationSettingsStore';
import { NewTaskInput, Task, UpdateTaskInput } from '@/types/task';
import { getUserTasksStorageKey } from '@/utils/storageKeys';

type TaskStore = {
  tasks: Task[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedTaskIds: string[];
  addTask: (task: NewTaskInput) => void;
  completeTask: (id: string) => void;
  deleteTask: (id: string) => void;
  updateTask: (id: string, updates: UpdateTaskInput) => void;
  syncTasksFromCloud: (userId: string) => Promise<void>;
  syncTasksToCloud: (userId: string) => Promise<void>;
  getActiveTasks: () => Task[];
  getCompletedTasks: () => Task[];
  getSortedTasks: () => Task[];
};

let activeTasksStorageKey: string | null = null;
let activeTasksUserId: string | null = null;

function createTaskId() {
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

  return 'Gagal sync tasks ke Supabase.';
}

function getMissingUserMessage() {
  return 'Tasks cloud sync gagal: userId aktif tidak tersedia.';
}

function getTaskTimestamp(task: Task) {
  const timestamp = new Date(task.updatedAt ?? task.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function withNormalizedReminder(task: Task): Task {
  return {
    ...task,
    reminderEnabled: task.reminderEnabled ?? true,
    reminderMinutesBefore: task.reminderMinutesBefore ?? 15,
  };
}

function mergeTaskPair(currentTask: Task, nextTask: Task) {
  const currentTime = getTaskTimestamp(currentTask);
  const nextTime = getTaskTimestamp(nextTask);
  const winner = nextTime >= currentTime ? nextTask : currentTask;
  const fallback = winner === nextTask ? currentTask : nextTask;

  if (!currentTask.completed && !nextTask.completed) {
    return winner;
  }

  return {
    ...winner,
    completed: true,
    completedAt: winner.completedAt ?? fallback.completedAt,
  };
}

function mergeTasks(localTasks: Task[], cloudTasks: Task[], pendingDeletedTaskIds: string[]) {
  const pendingDeletes = new Set(pendingDeletedTaskIds);
  const taskMap = new Map<string, Task>();

  for (const task of localTasks) {
    if (!pendingDeletes.has(task.id)) {
      taskMap.set(task.id, task);
    }
  }

  for (const task of cloudTasks) {
    if (pendingDeletes.has(task.id)) {
      continue;
    }

    const existingTask = taskMap.get(task.id);
    taskMap.set(task.id, existingTask ? mergeTaskPair(existingTask, task) : task);
  }

  return sortTasks(Array.from(taskMap.values()).map(withNormalizedReminder));
}

function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (!a.completed && !b.completed) {
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    }

    const aCompletedTime = new Date(a.completedAt ?? a.dueAt).getTime();
    const bCompletedTime = new Date(b.completedAt ?? b.dueAt).getTime();
    return bCompletedTime - aCompletedTime;
  });
}

function parseTasks(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedTasks = parsed?.state?.tasks ?? parsed?.tasks;
    return Array.isArray(persistedTasks) ? (persistedTasks as Task[]) : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedTaskIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds = parsed?.state?.pendingDeletedTaskIds ?? parsed?.pendingDeletedTaskIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeTasksForCloud(tasks: Task[]) {
  let changed = false;

  const normalizedTasks = tasks.map((task) => {
    const normalizedTask = withNormalizedReminder(task);

    if (isUuid(normalizedTask.id)) {
      return normalizedTask;
    }

    changed = true;
    return {
      ...normalizedTask,
      id: createTaskId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, tasks: normalizedTasks };
}

function filterCloudSafeDeletedTaskIds(taskIds: string[]) {
  const safeIds = taskIds.filter(isUuid);
  const skippedIds = taskIds.filter((taskId) => !isUuid(taskId));

  if (skippedIds.length > 0) {
    console.warn('[Tasks Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistTaskState(tasks: Task[], pendingDeletedTaskIds: string[]) {
  if (!activeTasksStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeTasksStorageKey,
    JSON.stringify({ state: { tasks, pendingDeletedTaskIds }, version: 0 })
  ).catch(() => undefined);
}

export async function loadTaskStoreForUser(userId: string) {
  activeTasksUserId = userId;
  activeTasksStorageKey = getUserTasksStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeTasksStorageKey);
  const parsedTasks = parseTasks(rawValue);
  const normalizedTasks = normalizeTasksForCloud(parsedTasks);
  const pendingDeletedTaskIds = filterCloudSafeDeletedTaskIds(parsePendingDeletedTaskIds(rawValue));

  if (normalizedTasks.changed) {
    console.warn('[Tasks Cloud Sync] normalized legacy task ids to UUID for cloud sync');
  }

  persistTaskState(normalizedTasks.tasks, pendingDeletedTaskIds);

  useTaskStore.setState({
    tasks: normalizedTasks.tasks,
    pendingDeletedTaskIds,
    isSyncing: false,
    syncError: null,
  });
  ensureLoadedTaskReminders(normalizedTasks.tasks);

  void useTaskStore
    .getState()
    .syncTasksFromCloud(userId)
    .then(() => useTaskStore.getState().syncTasksToCloud(userId));
}

export function clearTaskStoreRuntime() {
  activeTasksUserId = null;
  activeTasksStorageKey = null;
  useTaskStore.setState({
    tasks: [],
    pendingDeletedTaskIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

function syncTaskToCloud(task: Task) {
  if (!activeTasksUserId) {
    const message = getMissingUserMessage();
    console.warn('[Tasks Cloud Sync]', message, { taskId: task.id });
    useTaskStore.setState({ syncError: message });
    return;
  }

  void upsertTask(activeTasksUserId, task)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Tasks Cloud Sync] upsert failed', message);
        useTaskStore.setState({ syncError: message });
        return;
      }

      useTaskStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Tasks Cloud Sync] upsert threw', message);
      useTaskStore.setState({ syncError: message });
    });
}

function syncTaskDeleteToCloud(taskId: string) {
  if (!isUuid(taskId)) {
    console.warn('[Tasks Cloud Sync] skip delete for legacy non-UUID taskId', taskId);
    useTaskStore.setState((state) => {
      const pendingDeletedTaskIds = state.pendingDeletedTaskIds.filter((id) => id !== taskId);
      persistTaskState(state.tasks, pendingDeletedTaskIds);

      return { pendingDeletedTaskIds };
    });
    return;
  }

  if (!activeTasksUserId) {
    const message = getMissingUserMessage();
    console.warn('[Tasks Cloud Sync]', message, { taskId });
    useTaskStore.setState({ syncError: message });
    return;
  }

  void deleteTaskCloud(taskId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Tasks Cloud Sync] delete failed', message);
        useTaskStore.setState({ syncError: message });
        return;
      }

      useTaskStore.setState((state) => {
        const pendingDeletedTaskIds = state.pendingDeletedTaskIds.filter((id) => id !== taskId);
        persistTaskState(state.tasks, pendingDeletedTaskIds);

        return {
          pendingDeletedTaskIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Tasks Cloud Sync] delete threw', message);
      useTaskStore.setState({ syncError: message });
    });
}

function didTaskReminderConfigChange(previousTask: Task, nextTask: Task) {
  return (
    previousTask.title !== nextTask.title ||
    previousTask.dueAt !== nextTask.dueAt ||
    previousTask.completed !== nextTask.completed ||
    previousTask.reminderEnabled !== nextTask.reminderEnabled ||
    previousTask.reminderMinutesBefore !== nextTask.reminderMinutesBefore
  );
}

function updateTaskNotificationId(taskId: string, notificationId: string | undefined) {
  let taskToSync: Task | null = null;

  useTaskStore.setState((state) => {
    const tasks = state.tasks.map((task) =>
      task.id === taskId
        ? (taskToSync = withNormalizedReminder({
            ...task,
            notificationId,
            updatedAt: new Date().toISOString(),
          }))
        : task
    );

    persistTaskState(tasks, state.pendingDeletedTaskIds);
    return { tasks };
  });

  if (taskToSync) {
    syncTaskToCloud(taskToSync);
  }
}

function reconcileTaskReminder(
  task: Task,
  previousNotificationId?: string,
  options?: { requestPermission?: boolean; disableOnFailure?: boolean }
) {
  void (async () => {
    if (previousNotificationId) {
      await cancelTaskReminder(previousNotificationId).catch(() => undefined);
    }

    if (!getNotificationSettingsSnapshot().masterEnabled || !task.reminderEnabled || task.completed) {
      updateTaskNotificationId(task.id, undefined);
      return;
    }

    const notificationId = await scheduleTaskReminder(task, {
      requestPermission: options?.requestPermission,
    }).catch((error) => {
      console.warn('[Tasks Reminder] schedule failed', error);
      return null;
    });

    if (notificationId || options?.disableOnFailure !== false) {
      updateTaskNotificationId(task.id, notificationId ?? undefined);
    }
  })();
}

function ensureLoadedTaskReminders(tasks: Task[]) {
  void (async () => {
    if (!getNotificationSettingsSnapshot().masterEnabled) {
      return;
    }

    for (const task of tasks) {
      if (!task.reminderEnabled || task.completed) {
        continue;
      }

      const isScheduled = await isNotificationScheduled(task.notificationId).catch(() => false);

      if (!isScheduled) {
        reconcileTaskReminder(task, task.notificationId, {
          requestPermission: false,
          disableOnFailure: false,
        });
      }
    }
  })();
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedTaskIds: [],
  addTask: (task) => {
    let taskToSync: Task | null = null;

    set((state) => {
      taskToSync = {
        id: createTaskId(),
        title: task.title.trim(),
        description: task.description?.trim() || undefined,
        priority: task.priority,
        category: task.category.trim() || 'Personal',
        dueAt: task.dueAt,
        completed: false,
        reminderEnabled: task.reminderEnabled ?? true,
        reminderMinutesBefore: task.reminderMinutesBefore ?? 15,
        createdAt: new Date().toISOString(),
      };

      const tasks = [
        taskToSync,
        ...state.tasks,
      ];

      persistTaskState(tasks, state.pendingDeletedTaskIds);
      return { tasks };
    });

    if (taskToSync) {
      const nextTask = taskToSync as Task;
      if (nextTask.reminderEnabled) {
        reconcileTaskReminder(nextTask);
      } else {
        syncTaskToCloud(nextTask);
      }
    }
  },
  completeTask: (id) => {
    let taskToSync: Task | null = null;
    let previousNotificationId: string | undefined;

    set((state) => {
      const tasks = state.tasks.map((task) =>
        task.id === id && !task.completed
          ? (() => {
              previousNotificationId = task.notificationId;
              taskToSync = {
                ...task,
                completed: true,
                completedAt: new Date().toISOString(),
                notificationId: undefined,
                updatedAt: new Date().toISOString(),
              };
              return taskToSync;
            })()
          : task
      );

      persistTaskState(tasks, state.pendingDeletedTaskIds);
      return { tasks };
    });

    const completedTask = taskToSync as Task | null;

    if (completedTask) {
      void cancelTaskReminder(previousNotificationId).catch(() => undefined);
      syncTaskToCloud(completedTask);
    }
  },
  deleteTask: (id) => {
    const deletedTask = get().tasks.find((task) => task.id === id);

    set((state) => {
      const tasks = state.tasks.filter((task) => task.id !== id);
      const pendingDeletedTaskIds = state.pendingDeletedTaskIds.includes(id)
        ? state.pendingDeletedTaskIds
        : [...state.pendingDeletedTaskIds, id];

      persistTaskState(tasks, pendingDeletedTaskIds);
      return { pendingDeletedTaskIds, tasks };
    });

    void cancelTaskReminder(deletedTask?.notificationId).catch(() => undefined);
    syncTaskDeleteToCloud(id);
  },
  updateTask: (id, updates) => {
    let taskToSync: Task | null = null;
    let previousNotificationId: string | undefined;
    let shouldReconcileReminder = false;

    set((state) => {
      const tasks = state.tasks.map((task) => {
        if (task.id !== id || task.completed) {
          return task;
        }

        previousNotificationId = task.notificationId;
        taskToSync = withNormalizedReminder({
          ...task,
          ...updates,
          reminderEnabled: updates.reminderEnabled ?? task.reminderEnabled,
          reminderMinutesBefore: updates.reminderMinutesBefore ?? task.reminderMinutesBefore,
          updatedAt: new Date().toISOString(),
        });
        shouldReconcileReminder = didTaskReminderConfigChange(task, taskToSync);

        if (shouldReconcileReminder) {
          taskToSync.notificationId = undefined;
        }

        return taskToSync;
      });

      persistTaskState(tasks, state.pendingDeletedTaskIds);
      return { tasks };
    });

    if (taskToSync) {
      if (shouldReconcileReminder) {
        reconcileTaskReminder(taskToSync, previousNotificationId);
      } else {
        syncTaskToCloud(taskToSync);
      }
    }
  },
  syncTasksFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchTasks(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const tasks = mergeTasks(state.tasks, data ?? [], state.pendingDeletedTaskIds);
      persistTaskState(tasks, state.pendingDeletedTaskIds);

      return {
        tasks,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
    ensureLoadedTaskReminders(get().tasks);
  },
  syncTasksToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedTaskIds = [...get().pendingDeletedTaskIds];

      for (const taskId of pendingDeletedTaskIds) {
        if (!isUuid(taskId)) {
          console.warn('[Tasks Cloud Sync] skip sync delete for legacy non-UUID taskId', taskId);
          continue;
        }

        const { error } = await deleteTaskCloud(taskId);

        if (error) {
          throw error;
        }
      }

      const normalizedTasks = normalizeTasksForCloud(get().tasks);
      const tasks = normalizedTasks.tasks;

      if (normalizedTasks.changed) {
        persistTaskState(tasks, pendingDeletedTaskIds.filter(isUuid));
        set({ tasks, pendingDeletedTaskIds: pendingDeletedTaskIds.filter(isUuid) });
      }

      for (const task of tasks) {
        const { error } = await upsertTask(userId, task);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistTaskState(state.tasks, []);

        return {
          pendingDeletedTaskIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  getActiveTasks: () => get().tasks.filter((task) => !task.completed),
  getCompletedTasks: () => get().tasks.filter((task) => task.completed),
  getSortedTasks: () => sortTasks(get().tasks),
}));
