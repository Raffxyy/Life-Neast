import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

type PersistedAppLockSettings = {
  appLockEnabled: boolean;
  lockAfterBackgroundMinutes: number;
  biometricPromptDismissed?: boolean;
};

type AppLockStore = {
  activeUserId: string | null;
  appLockEnabled: boolean;
  isUnlocked: boolean;
  isCheckingLock: boolean;
  lastUnlockedAt?: string | null;
  lockAfterBackgroundMinutes: number;
  biometricPromptDismissed: boolean;
  loadAppLockForUser: (userId: string) => Promise<void>;
  enableAppLock: (userId: string) => Promise<void>;
  disableAppLock: (userId: string) => Promise<void>;
  lockApp: () => void;
  unlockApp: () => void;
  setLockAfterBackgroundMinutes: (minutes: number) => Promise<void>;
  markBiometricPromptDismissed: (userId: string) => Promise<void>;
  clearRuntimeLockState: () => void;
};

const DEFAULT_LOCK_AFTER_MINUTES = 1;

function getAppLockStorageKey(userId: string) {
  return `lifeneast:${userId}:app-lock-settings`;
}

function normalizeSettings(settings?: Partial<PersistedAppLockSettings> | null) {
  return {
    appLockEnabled: settings?.appLockEnabled ?? false,
    lockAfterBackgroundMinutes: normalizeLockMinutes(settings?.lockAfterBackgroundMinutes),
    biometricPromptDismissed: settings?.biometricPromptDismissed ?? false,
  };
}

function normalizeLockMinutes(minutes: unknown) {
  const numericValue = Number(minutes);

  if (numericValue === 0 || numericValue === 1 || numericValue === 5) {
    return numericValue;
  }

  return DEFAULT_LOCK_AFTER_MINUTES;
}

async function readSettings(userId: string) {
  const rawSettings = await AsyncStorage.getItem(getAppLockStorageKey(userId));
  return normalizeSettings(rawSettings ? JSON.parse(rawSettings) : null);
}

async function persistSettings(userId: string, settings: PersistedAppLockSettings) {
  await AsyncStorage.setItem(getAppLockStorageKey(userId), JSON.stringify(normalizeSettings(settings)));
}

export const useAppLockStore = create<AppLockStore>((set, get) => ({
  activeUserId: null,
  appLockEnabled: false,
  isUnlocked: true,
  isCheckingLock: false,
  lastUnlockedAt: null,
  lockAfterBackgroundMinutes: DEFAULT_LOCK_AFTER_MINUTES,
  biometricPromptDismissed: false,

  loadAppLockForUser: async (userId) => {
    if (!userId) {
      return;
    }

    set({ isCheckingLock: true });

    try {
      const settings = await readSettings(userId);
      const currentState = get();
      const isSameUser = currentState.activeUserId === userId;
      const shouldStayUnlocked =
        isSameUser && currentState.appLockEnabled === settings.appLockEnabled
          ? currentState.isUnlocked
          : !settings.appLockEnabled;

      set({
        activeUserId: userId,
        appLockEnabled: settings.appLockEnabled,
        biometricPromptDismissed: settings.biometricPromptDismissed,
        isCheckingLock: false,
        isUnlocked: shouldStayUnlocked,
        lastUnlockedAt: shouldStayUnlocked ? currentState.lastUnlockedAt : null,
        lockAfterBackgroundMinutes: settings.lockAfterBackgroundMinutes,
      });
    } catch (error) {
      console.warn('[AppLock] Failed to load settings', error);
      set({
        activeUserId: userId,
        appLockEnabled: false,
        biometricPromptDismissed: false,
        isCheckingLock: false,
        isUnlocked: true,
        lockAfterBackgroundMinutes: DEFAULT_LOCK_AFTER_MINUTES,
      });
    }
  },

  enableAppLock: async (userId) => {
    const settings = {
      appLockEnabled: true,
      biometricPromptDismissed: true,
      lockAfterBackgroundMinutes: get().lockAfterBackgroundMinutes,
    };

    await persistSettings(userId, settings);
    set({
      activeUserId: userId,
      appLockEnabled: true,
      biometricPromptDismissed: true,
      isUnlocked: true,
      lastUnlockedAt: new Date().toISOString(),
    });
  },

  disableAppLock: async (userId) => {
    const settings = {
      appLockEnabled: false,
      biometricPromptDismissed: true,
      lockAfterBackgroundMinutes: get().lockAfterBackgroundMinutes,
    };

    await persistSettings(userId, settings);
    set({
      activeUserId: userId,
      appLockEnabled: false,
      biometricPromptDismissed: true,
      isUnlocked: true,
      lastUnlockedAt: new Date().toISOString(),
    });
  },

  lockApp: () => {
    if (!get().appLockEnabled) {
      return;
    }

    set({ isUnlocked: false, lastUnlockedAt: null });
  },

  unlockApp: () => {
    set({ isUnlocked: true, lastUnlockedAt: new Date().toISOString() });
  },

  setLockAfterBackgroundMinutes: async (minutes) => {
    const nextMinutes = normalizeLockMinutes(minutes);
    const userId = get().activeUserId;

    set({ lockAfterBackgroundMinutes: nextMinutes });

    if (!userId) {
      return;
    }

    await persistSettings(userId, {
      appLockEnabled: get().appLockEnabled,
      biometricPromptDismissed: get().biometricPromptDismissed,
      lockAfterBackgroundMinutes: nextMinutes,
    });
  },

  markBiometricPromptDismissed: async (userId) => {
    await persistSettings(userId, {
      appLockEnabled: get().appLockEnabled,
      biometricPromptDismissed: true,
      lockAfterBackgroundMinutes: get().lockAfterBackgroundMinutes,
    });

    set({ activeUserId: userId, biometricPromptDismissed: true });
  },

  clearRuntimeLockState: () =>
    set({
      activeUserId: null,
      appLockEnabled: false,
      biometricPromptDismissed: false,
      isCheckingLock: false,
      isUnlocked: true,
      lastUnlockedAt: null,
      lockAfterBackgroundMinutes: DEFAULT_LOCK_AFTER_MINUTES,
    }),
}));

export const loadAppLockForUser = (userId: string) =>
  useAppLockStore.getState().loadAppLockForUser(userId);

export const clearRuntimeLockState = () => useAppLockStore.getState().clearRuntimeLockState();
