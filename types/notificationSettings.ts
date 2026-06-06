import { GoalReminderFrequency } from '@/types/goal';

export type TaskReminderMinutes = 5 | 15 | 30 | 60;

export type NotificationSettings = {
  masterEnabled: boolean;
  defaultTaskReminderMinutes: TaskReminderMinutes;
  defaultHabitReminderTime: string;
  defaultGoalReminderFrequency: GoalReminderFrequency;
  defaultGoalReminderDay: number;
  defaultGoalReminderDate: number;
  defaultGoalReminderTime: string;
  journalReminderEnabled: boolean;
  journalReminderTime: string;
  journalNotificationId?: string;
};
