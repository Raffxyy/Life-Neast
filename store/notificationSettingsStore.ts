import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  cancelAllNotifications,
  cancelJournalReminder,
  isNotificationScheduled,
  scheduleJournalReminder,
} from '@/services/notificationService';
import { NotificationSettings } from '@/types/notificationSettings';

const NOTIFICATION_SETTINGS_KEY = 'lifeneast.notification-settings';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  masterEnabled: true,
  defaultTaskReminderMinutes: 15,
  defaultHabitReminderTime: '19:00',
  defaultGoalReminderFrequency: 'weekly',
  defaultGoalReminderDay: 5,
  defaultGoalReminderDate: 1,
  defaultGoalReminderTime: '19:00',
  journalReminderEnabled: false,
  journalReminderTime: '21:00',
};

type NotificationSettingsStore = {
  settings: NotificationSettings;
  isHydrated: boolean;
  isSaving: boolean;
  error?: string;
  hydrateSettings: () => Promise<void>;
  updateSettings: (updates: Partial<NotificationSettings>) => Promise<void>;
  cancelAllScheduledNotifications: () => Promise<void>;
  clearError: () => void;
};

function normalizeSettings(settings?: Partial<NotificationSettings> | null): NotificationSettings {
  return {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    ...(settings ?? {}),
    defaultTaskReminderMinutes:
      settings?.defaultTaskReminderMinutes ?? DEFAULT_NOTIFICATION_SETTINGS.defaultTaskReminderMinutes,
    defaultGoalReminderDay: clampNumber(settings?.defaultGoalReminderDay, 0, 6, 5),
    defaultGoalReminderDate: clampNumber(settings?.defaultGoalReminderDate, 1, 31, 1),
  };
}

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return fallback;
  }

  return Math.max(min, Math.min(numericValue, max));
}

async function persistSettings(settings: NotificationSettings) {
  await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
}

function isJournalConfigChanged(
  previousSettings: NotificationSettings,
  nextSettings: NotificationSettings
) {
  return (
    previousSettings.masterEnabled !== nextSettings.masterEnabled ||
    previousSettings.journalReminderEnabled !== nextSettings.journalReminderEnabled ||
    previousSettings.journalReminderTime !== nextSettings.journalReminderTime
  );
}

async function reconcileJournalReminder(
  previousSettings: NotificationSettings,
  nextSettings: NotificationSettings,
  requestPermission: boolean
) {
  if (previousSettings.journalNotificationId) {
    await cancelJournalReminder(previousSettings.journalNotificationId);
  }

  if (!nextSettings.masterEnabled || !nextSettings.journalReminderEnabled) {
    return { ...nextSettings, journalNotificationId: undefined };
  }

  const notificationId = await scheduleJournalReminder(nextSettings, { requestPermission });

  return { ...nextSettings, journalNotificationId: notificationId ?? undefined };
}

export const useNotificationSettingsStore = create<NotificationSettingsStore>((set, get) => ({
  settings: DEFAULT_NOTIFICATION_SETTINGS,
  isHydrated: false,
  isSaving: false,
  error: undefined,

  hydrateSettings: async () => {
    if (get().isHydrated) {
      return;
    }

    try {
      const rawSettings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
      const parsedSettings = rawSettings ? JSON.parse(rawSettings) : null;
      let nextSettings = normalizeSettings(parsedSettings);

      if (nextSettings.masterEnabled && nextSettings.journalReminderEnabled) {
        const isScheduled = await isNotificationScheduled(nextSettings.journalNotificationId).catch(
          () => false
        );

        if (!isScheduled) {
          const notificationId = await scheduleJournalReminder(nextSettings, {
            requestPermission: false,
          });
          nextSettings = {
            ...nextSettings,
            journalNotificationId: notificationId ?? nextSettings.journalNotificationId,
          };
        }
      }

      set({ settings: nextSettings, isHydrated: true, error: undefined });
      await persistSettings(nextSettings);
    } catch (error) {
      console.warn('[Notification Settings] hydrate failed', error);
      set({
        settings: DEFAULT_NOTIFICATION_SETTINGS,
        isHydrated: true,
        error: 'Pengaturan notifikasi gagal dimuat.',
      });
    }
  },

  updateSettings: async (updates) => {
    const previousSettings = get().settings;
    let nextSettings = normalizeSettings({ ...previousSettings, ...updates });

    set({ settings: nextSettings, isSaving: true, error: undefined });

    try {
      if (previousSettings.masterEnabled && !nextSettings.masterEnabled) {
        await cancelAllNotifications();
        nextSettings = { ...nextSettings, journalNotificationId: undefined };
        set({ settings: nextSettings });
      } else if (isJournalConfigChanged(previousSettings, nextSettings)) {
        nextSettings = await reconcileJournalReminder(previousSettings, nextSettings, true);
        set({ settings: nextSettings });
      }

      await persistSettings(nextSettings);
      set({ isSaving: false, error: undefined });
    } catch (error) {
      console.warn('[Notification Settings] save failed', error);
      set({
        settings: previousSettings,
        isSaving: false,
        error: 'Pengaturan notifikasi gagal disimpan.',
      });
      await persistSettings(previousSettings);
    }
  },

  cancelAllScheduledNotifications: async () => {
    const previousSettings = get().settings;
    const nextSettings = { ...previousSettings, journalNotificationId: undefined };

    try {
      await cancelAllNotifications();
      await persistSettings(nextSettings);
      set({ settings: nextSettings, error: undefined });
    } catch (error) {
      console.warn('[Notification Settings] cancel all failed', error);
      set({ error: 'Gagal membatalkan semua jadwal notifikasi.' });
    }
  },

  clearError: () => set({ error: undefined }),
}));

export function getNotificationSettingsSnapshot() {
  return useNotificationSettingsStore.getState().settings;
}
