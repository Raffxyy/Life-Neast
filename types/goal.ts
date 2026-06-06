export type GoalType = 'number' | 'money' | 'percent';
export type GoalStatus = 'active' | 'completed' | 'archived';
export type GoalReminderFrequency = 'daily' | 'weekly' | 'monthly';

export type Goal = {
  id: string;
  title: string;
  description?: string;
  category: string;
  type: GoalType;
  targetValue: number;
  currentValue: number;
  deadline?: string;
  status: GoalStatus;
  reminderEnabled: boolean;
  reminderFrequency: GoalReminderFrequency;
  reminderDay?: number;
  reminderDate?: number;
  reminderTime: string;
  notificationId?: string;
  createdAt: string;
  updatedAt?: string;
};

export type NewGoalInput = {
  title: string;
  description?: string;
  category: string;
  type: GoalType;
  targetValue: number;
  currentValue?: number;
  deadline?: string;
  reminderEnabled?: boolean;
  reminderFrequency?: GoalReminderFrequency;
  reminderDay?: number;
  reminderDate?: number;
  reminderTime?: string;
};

export type UpdateGoalInput = Partial<Omit<Goal, 'id' | 'createdAt'>>;
