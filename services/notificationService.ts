import { Alert, Platform } from 'react-native';

import { Goal, GoalReminderFrequency } from '@/types/goal';
import { Habit } from '@/types/habit';
import { NotificationSettings } from '@/types/notificationSettings';
import { Task } from '@/types/task';

const NOTIFICATION_CHANNEL_ID = 'default';

type NotificationsModule = typeof import('expo-notifications');
type ScheduleOptions = {
  requestPermission?: boolean;
};

let notificationsModulePromise: Promise<NotificationsModule> | null = null;
let notificationHandlerConfigured = false;

async function getNotifications() {
  if (!notificationsModulePromise) {
    notificationsModulePromise = import('expo-notifications');
  }

  const Notifications = await notificationsModulePromise;

  if (!notificationHandlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    notificationHandlerConfigured = true;
  }

  return Notifications;
}

function parseReminderTime(reminderTime: string) {
  const [rawHour, rawMinute] = reminderTime.split(':');
  const hour = Math.max(0, Math.min(Number(rawHour) || 0, 23));
  const minute = Math.max(0, Math.min(Number(rawMinute) || 0, 59));

  return { hour, minute };
}

function createCandidateDate(hour: number, minute: number, now = new Date()) {
  const candidate = new Date(now);
  candidate.setHours(hour, minute, 0, 0);
  return candidate;
}

function getNextDailyTriggerDate(reminderTime: string, now = new Date()) {
  const { hour, minute } = parseReminderTime(reminderTime);
  const candidate = createCandidateDate(hour, minute, now);

  if (candidate.getTime() <= now.getTime()) {
    candidate.setDate(candidate.getDate() + 1);
  }

  return candidate;
}

function getNextWeeklyTriggerDate(day: number, reminderTime: string, now = new Date()) {
  const { hour, minute } = parseReminderTime(reminderTime);
  const targetDay = Math.max(0, Math.min(day, 6));
  const candidate = createCandidateDate(hour, minute, now);
  const daysUntilTarget = (targetDay - now.getDay() + 7) % 7;
  candidate.setDate(candidate.getDate() + daysUntilTarget);

  if (candidate.getTime() <= now.getTime()) {
    candidate.setDate(candidate.getDate() + 7);
  }

  return candidate;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getNextMonthlyTriggerDate(date: number, reminderTime: string, now = new Date()) {
  const { hour, minute } = parseReminderTime(reminderTime);
  const targetDate = Math.max(1, Math.min(date, 31));
  const candidate = createCandidateDate(hour, minute, now);
  candidate.setDate(Math.min(targetDate, getDaysInMonth(candidate.getFullYear(), candidate.getMonth())));

  if (candidate.getTime() <= now.getTime()) {
    candidate.setMonth(candidate.getMonth() + 1, 1);
    candidate.setDate(Math.min(targetDate, getDaysInMonth(candidate.getFullYear(), candidate.getMonth())));
  }

  return candidate;
}

function getNextGoalTriggerDate(goal: Goal) {
  const frequency: GoalReminderFrequency = goal.reminderFrequency ?? 'weekly';

  if (frequency === 'daily') {
    return getNextDailyTriggerDate(goal.reminderTime ?? '19:00');
  }

  if (frequency === 'monthly') {
    return getNextMonthlyTriggerDate(goal.reminderDate ?? 1, goal.reminderTime ?? '19:00');
  }

  return getNextWeeklyTriggerDate(goal.reminderDay ?? 5, goal.reminderTime ?? '19:00');
}

function getTaskReminderTriggerDate(task: Task) {
  const dueDate = new Date(task.dueAt);
  const reminderTime = new Date(
    dueDate.getTime() - Math.max(0, task.reminderMinutesBefore ?? 15) * 60 * 1000
  );
  const now = new Date();

  if (!Number.isFinite(dueDate.getTime()) || dueDate.getTime() <= now.getTime()) {
    console.warn('[Notifications] skip task reminder: deadline already passed or invalid', {
      taskId: task.id,
      dueAt: task.dueAt,
    });
    return null;
  }

  if (reminderTime.getTime() <= now.getTime()) {
    const fallbackTime = new Date(now.getTime() + 10 * 1000);
    console.warn('[Notifications] task reminder too close, scheduling nearest safe time', {
      taskId: task.id,
      dueAt: task.dueAt,
      triggerTime: fallbackTime.toISOString(),
    });
    return fallbackTime;
  }

  return reminderTime;
}

async function ensureAndroidChannel(Notifications: NotificationsModule) {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
    name: 'LifeNeast Reminder',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    sound: 'default',
  });
}

function showPermissionAlert() {
  Alert.alert(
    'Izin notifikasi belum aktif',
    'Izin notifikasi belum aktif. Aktifkan dari pengaturan HP.'
  );
}

async function getPermissionStatus(Notifications: NotificationsModule) {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

async function hasNotificationPermission() {
  const Notifications = await getNotifications();
  await ensureAndroidChannel(Notifications);
  return (await getPermissionStatus(Notifications)) === 'granted';
}

export async function requestNotificationPermission() {
  const Notifications = await getNotifications();
  await ensureAndroidChannel(Notifications);

  const existingStatus = await getPermissionStatus(Notifications);

  if (existingStatus === 'granted') {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  const isGranted = status === 'granted';

  if (!isGranted) {
    showPermissionAlert();
  }

  return isGranted;
}

async function canSchedule(options?: ScheduleOptions) {
  return options?.requestPermission === false
    ? hasNotificationPermission()
    : requestNotificationPermission();
}

export async function scheduleHabitReminder(habit: Habit, options?: ScheduleOptions) {
  if (!habit.reminderEnabled) {
    return null;
  }

  const hasPermission = await canSchedule(options);

  if (!hasPermission) {
    return null;
  }

  const Notifications = await getNotifications();
  const triggerDate = getNextDailyTriggerDate(habit.reminderTime ?? '19:00');
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Saatnya habit',
      body: `Jangan lupa checklist ${habit.name} hari ini.`,
      sound: 'default',
      data: { type: 'habit-reminder', habitId: habit.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNEL_ID,
      date: triggerDate,
    },
  });

  return notificationId;
}

export async function scheduleGoalReminder(goal: Goal, options?: ScheduleOptions) {
  if (!goal.reminderEnabled || goal.status !== 'active') {
    return null;
  }

  const hasPermission = await canSchedule(options);

  if (!hasPermission) {
    return null;
  }

  const Notifications = await getNotifications();
  const triggerDate = getNextGoalTriggerDate(goal);
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Waktunya isi tabungan',
      body: `Jangan lupa tambah progress untuk ${goal.title}.`,
      sound: 'default',
      data: { type: 'goal-reminder', goalId: goal.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNEL_ID,
      date: triggerDate,
    },
  });

  return notificationId;
}

export async function scheduleTaskReminder(task: Task, options?: ScheduleOptions) {
  if (!task.reminderEnabled || task.completed) {
    return null;
  }

  const triggerDate = getTaskReminderTriggerDate(task);

  if (!triggerDate) {
    return null;
  }

  const hasPermission = await canSchedule(options);

  if (!hasPermission) {
    return null;
  }

  const Notifications = await getNotifications();
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Deadline tugas mendekat',
      body: `${task.title} jatuh tempo sebentar lagi.`,
      sound: 'default',
      data: { type: 'task-reminder', taskId: task.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNEL_ID,
      date: triggerDate,
    },
  });

  return notificationId;
}

export async function scheduleJournalReminder(
  settings: NotificationSettings,
  options?: ScheduleOptions
) {
  if (!settings.masterEnabled || !settings.journalReminderEnabled) {
    return null;
  }

  const hasPermission = await canSchedule(options);

  if (!hasPermission) {
    return null;
  }

  const Notifications = await getNotifications();
  const { hour, minute } = parseReminderTime(settings.journalReminderTime || '21:00');
  const triggerDate = getNextDailyTriggerDate(settings.journalReminderTime || '21:00');
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Catat harimu',
      body: 'Tulis jurnal singkat sebelum tidur.',
      sound: 'default',
      data: { type: 'journal-reminder' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      channelId: NOTIFICATION_CHANNEL_ID,
      hour,
      minute,
    },
  });

  return notificationId;
}

export async function scheduleTestNotification(seconds = 10) {
  const hasPermission = await requestNotificationPermission();

  if (!hasPermission) {
    return null;
  }

  const Notifications = await getNotifications();
  const triggerDate = new Date(Date.now() + seconds * 1000);
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'LifeNeast test notification',
      body: `Notifikasi test ${seconds} detik berhasil dijadwalkan.`,
      sound: 'default',
      data: { type: 'test-notification' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNEL_ID,
      date: triggerDate,
    },
  });

  return notificationId;
}

export async function isNotificationScheduled(notificationId?: string | null) {
  if (!notificationId) {
    return false;
  }

  const Notifications = await getNotifications();
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
  return scheduledNotifications.some((notification) => notification.identifier === notificationId);
}

export async function cancelNotification(notificationId?: string | null) {
  if (!notificationId) {
    return;
  }

  const Notifications = await getNotifications();
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export function cancelHabitReminder(notificationId?: string | null) {
  return cancelNotification(notificationId);
}

export function cancelGoalReminder(notificationId?: string | null) {
  return cancelNotification(notificationId);
}

export function cancelTaskReminder(notificationId?: string | null) {
  return cancelNotification(notificationId);
}

export function cancelJournalReminder(notificationId?: string | null) {
  return cancelNotification(notificationId);
}

export function cancelAllNotifications() {
  return getNotifications().then((Notifications) =>
    Notifications.cancelAllScheduledNotificationsAsync()
  );
}
