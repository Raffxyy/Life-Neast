import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { deleteJournalCloud, fetchJournals, upsertJournal } from '@/services/journalService';
import { Journal, JournalMood, NewJournalInput, UpdateJournalInput } from '@/types/journal';
import { getMoodEmoji, getMoodSummary, getTodayJournal, sortJournals } from '@/utils/journal';
import { getUserJournalStorageKey } from '@/utils/storageKeys';

type JournalStore = {
  journals: Journal[];
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingDeletedJournalIds: string[];
  addJournal: (journal: NewJournalInput) => void;
  updateJournal: (id: string, updates: UpdateJournalInput) => void;
  deleteJournal: (id: string) => void;
  syncJournalsFromCloud: (userId: string) => Promise<void>;
  syncJournalsToCloud: (userId: string) => Promise<void>;
  getTodayJournal: () => Journal | undefined;
  getSortedJournals: () => Journal[];
  getMoodSummary: () => Record<JournalMood, number>;
};

let activeJournalStorageKey: string | null = null;
let activeJournalUserId: string | null = null;

function createJournalId() {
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

  return 'Gagal sync journal ke Supabase.';
}

function getMissingUserMessage() {
  return 'Journal cloud sync gagal: userId aktif tidak tersedia.';
}

function getJournalTimestamp(journal: Journal) {
  const timestamp = new Date(journal.updatedAt ?? journal.createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function normalizeJournal(journal: Journal): Journal {
  return {
    ...journal,
    moodEmoji: journal.moodEmoji || getMoodEmoji(journal.mood),
    tags: Array.from(new Set(journal.tags)),
  };
}

function mergeJournalPair(currentJournal: Journal, nextJournal: Journal) {
  return getJournalTimestamp(nextJournal) >= getJournalTimestamp(currentJournal)
    ? normalizeJournal(nextJournal)
    : normalizeJournal(currentJournal);
}

function mergeJournals(
  localJournals: Journal[],
  cloudJournals: Journal[],
  pendingDeletedJournalIds: string[]
) {
  const pendingDeletes = new Set(pendingDeletedJournalIds);
  const journalMap = new Map<string, Journal>();

  for (const journal of localJournals) {
    if (!pendingDeletes.has(journal.id)) {
      journalMap.set(journal.id, normalizeJournal(journal));
    }
  }

  for (const journal of cloudJournals) {
    if (pendingDeletes.has(journal.id)) {
      continue;
    }

    const normalizedJournal = normalizeJournal(journal);
    const existingJournal = journalMap.get(journal.id);
    journalMap.set(
      journal.id,
      existingJournal ? mergeJournalPair(existingJournal, normalizedJournal) : normalizedJournal
    );
  }

  return sortJournals(Array.from(journalMap.values()));
}

function parseJournals(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedJournals = parsed?.state?.journals ?? parsed?.journals;
    return Array.isArray(persistedJournals) ? (persistedJournals as Journal[]) : [];
  } catch {
    return [];
  }
}

function parsePendingDeletedJournalIds(rawValue: string | null) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    const persistedIds =
      parsed?.state?.pendingDeletedJournalIds ?? parsed?.pendingDeletedJournalIds;
    return Array.isArray(persistedIds) ? (persistedIds as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeJournalsForCloud(journals: Journal[]) {
  let changed = false;

  const normalizedJournals = journals.map((journal) => {
    const normalizedJournal = normalizeJournal(journal);

    if (isUuid(normalizedJournal.id)) {
      return normalizedJournal;
    }

    changed = true;
    return {
      ...normalizedJournal,
      id: createJournalId(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { changed, journals: normalizedJournals };
}

function filterCloudSafeDeletedJournalIds(journalIds: string[]) {
  const safeIds = journalIds.filter(isUuid);
  const skippedIds = journalIds.filter((journalId) => !isUuid(journalId));

  if (skippedIds.length > 0) {
    console.warn('[Journal Cloud Sync] skip legacy non-UUID pending deletes', skippedIds);
  }

  return safeIds;
}

function persistJournalState(journals: Journal[], pendingDeletedJournalIds: string[]) {
  if (!activeJournalStorageKey) {
    return;
  }

  AsyncStorage.setItem(
    activeJournalStorageKey,
    JSON.stringify({ state: { journals, pendingDeletedJournalIds }, version: 0 })
  ).catch(() => undefined);
}

export async function loadJournalStoreForUser(userId: string) {
  activeJournalUserId = userId;
  activeJournalStorageKey = getUserJournalStorageKey(userId);
  const rawValue = await AsyncStorage.getItem(activeJournalStorageKey);
  const parsedJournals = parseJournals(rawValue);
  const normalizedJournals = normalizeJournalsForCloud(parsedJournals);
  const pendingDeletedJournalIds = filterCloudSafeDeletedJournalIds(
    parsePendingDeletedJournalIds(rawValue)
  );

  if (normalizedJournals.changed) {
    console.warn('[Journal Cloud Sync] normalized legacy journal ids to UUID for cloud sync');
  }

  persistJournalState(normalizedJournals.journals, pendingDeletedJournalIds);

  useJournalStore.setState({
    journals: normalizedJournals.journals,
    pendingDeletedJournalIds,
    isSyncing: false,
    syncError: null,
  });

  void useJournalStore
    .getState()
    .syncJournalsFromCloud(userId)
    .then(() => useJournalStore.getState().syncJournalsToCloud(userId));
}

export function clearJournalStoreRuntime() {
  activeJournalUserId = null;
  activeJournalStorageKey = null;
  useJournalStore.setState({
    journals: [],
    pendingDeletedJournalIds: [],
    isSyncing: false,
    syncError: null,
    lastSyncedAt: null,
  });
}

function syncJournalToCloud(journal: Journal) {
  if (!activeJournalUserId) {
    const message = getMissingUserMessage();
    console.warn('[Journal Cloud Sync]', message, { journalId: journal.id });
    useJournalStore.setState({ syncError: message });
    return;
  }

  void upsertJournal(activeJournalUserId, normalizeJournal(journal))
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Journal Cloud Sync] upsert failed', message);
        useJournalStore.setState({ syncError: message });
        return;
      }

      useJournalStore.setState({
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Journal Cloud Sync] upsert threw', message);
      useJournalStore.setState({ syncError: message });
    });
}

function syncJournalDeleteToCloud(journalId: string) {
  if (!isUuid(journalId)) {
    console.warn('[Journal Cloud Sync] skip delete for legacy non-UUID journalId', journalId);
    useJournalStore.setState((state) => {
      const pendingDeletedJournalIds = state.pendingDeletedJournalIds.filter(
        (id) => id !== journalId
      );
      persistJournalState(state.journals, pendingDeletedJournalIds);

      return { pendingDeletedJournalIds };
    });
    return;
  }

  if (!activeJournalUserId) {
    const message = getMissingUserMessage();
    console.warn('[Journal Cloud Sync]', message, { journalId });
    useJournalStore.setState({ syncError: message });
    return;
  }

  void deleteJournalCloud(journalId)
    .then(({ error }) => {
      if (error) {
        const message = getErrorMessage(error);
        console.warn('[Journal Cloud Sync] delete failed', message);
        useJournalStore.setState({ syncError: message });
        return;
      }

      useJournalStore.setState((state) => {
        const pendingDeletedJournalIds = state.pendingDeletedJournalIds.filter(
          (id) => id !== journalId
        );
        persistJournalState(state.journals, pendingDeletedJournalIds);

        return {
          pendingDeletedJournalIds,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Journal Cloud Sync] delete threw', message);
      useJournalStore.setState({ syncError: message });
    });
}

export const useJournalStore = create<JournalStore>((set, get) => ({
  journals: [],
  isSyncing: false,
  syncError: null,
  lastSyncedAt: null,
  pendingDeletedJournalIds: [],
  addJournal: (journal) => {
    let journalToSync: Journal | null = null;

    set((state) => {
      journalToSync = normalizeJournal({
        id: createJournalId(),
        title: journal.title.trim(),
        content: journal.content.trim(),
        mood: journal.mood,
        moodEmoji: journal.moodEmoji,
        tags: journal.tags,
        date: journal.date,
        createdAt: new Date().toISOString(),
      });

      const journals = [journalToSync, ...state.journals];

      persistJournalState(journals, state.pendingDeletedJournalIds);
      return { journals };
    });

    if (journalToSync) {
      syncJournalToCloud(journalToSync);
    }
  },
  updateJournal: (id, updates) => {
    let journalToSync: Journal | null = null;

    set((state) => {
      const journals = state.journals.map((journal) =>
        journal.id === id
          ? (journalToSync = normalizeJournal({
              ...journal,
              ...updates,
              title: updates.title?.trim() ?? journal.title,
              content: updates.content?.trim() ?? journal.content,
              moodEmoji: updates.mood
                ? getMoodEmoji(updates.mood)
                : updates.moodEmoji ?? journal.moodEmoji,
              tags: updates.tags ?? journal.tags,
              updatedAt: new Date().toISOString(),
            }))
          : journal
      );

      persistJournalState(journals, state.pendingDeletedJournalIds);
      return { journals };
    });

    if (journalToSync) {
      syncJournalToCloud(journalToSync);
    }
  },
  deleteJournal: (id) => {
    set((state) => {
      const journals = state.journals.filter((journal) => journal.id !== id);
      const pendingDeletedJournalIds = state.pendingDeletedJournalIds.includes(id)
        ? state.pendingDeletedJournalIds
        : [...state.pendingDeletedJournalIds, id];

      persistJournalState(journals, pendingDeletedJournalIds);
      return { journals, pendingDeletedJournalIds };
    });

    syncJournalDeleteToCloud(id);
  },
  syncJournalsFromCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    const { data, error } = await fetchJournals(userId);

    if (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
      return;
    }

    set((state) => {
      const journals = mergeJournals(
        state.journals,
        data ?? [],
        state.pendingDeletedJournalIds
      );
      persistJournalState(journals, state.pendingDeletedJournalIds);

      return {
        journals,
        isSyncing: false,
        syncError: null,
        lastSyncedAt: new Date().toISOString(),
      };
    });
  },
  syncJournalsToCloud: async (userId) => {
    set({ isSyncing: true, syncError: null });

    try {
      const pendingDeletedJournalIds = [...get().pendingDeletedJournalIds];

      for (const journalId of pendingDeletedJournalIds) {
        if (!isUuid(journalId)) {
          console.warn('[Journal Cloud Sync] skip sync delete for legacy non-UUID journalId', journalId);
          continue;
        }

        const { error } = await deleteJournalCloud(journalId);

        if (error) {
          throw error;
        }
      }

      const normalizedJournals = normalizeJournalsForCloud(get().journals);
      const journals = normalizedJournals.journals;

      if (normalizedJournals.changed) {
        const safePendingDeletedJournalIds = pendingDeletedJournalIds.filter(isUuid);
        persistJournalState(journals, safePendingDeletedJournalIds);
        set({ journals, pendingDeletedJournalIds: safePendingDeletedJournalIds });
      }

      for (const journal of journals) {
        const { error } = await upsertJournal(userId, journal);

        if (error) {
          throw error;
        }
      }

      set((state) => {
        persistJournalState(state.journals, []);

        return {
          pendingDeletedJournalIds: [],
          isSyncing: false,
          syncError: null,
          lastSyncedAt: new Date().toISOString(),
        };
      });
    } catch (error) {
      set({ isSyncing: false, syncError: getErrorMessage(error) });
    }
  },
  getTodayJournal: () => getTodayJournal(get().journals),
  getSortedJournals: () => sortJournals(get().journals),
  getMoodSummary: () => getMoodSummary(get().journals),
}));
