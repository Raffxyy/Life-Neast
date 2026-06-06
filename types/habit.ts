export type Habit = {
  id: string;
  name: string;
  description?: string;
  icon: string;
  category: string;
  targetDays: number[];
  completedDates: string[];
  streak: number;
  reminderEnabled: boolean;
  reminderTime: string;
  notificationId?: string;
  createdAt: string;
  updatedAt?: string;
};

export type NewHabitInput = {
  name: string;
  description?: string;
  icon: string;
  category: string;
  targetDays: number[];
  reminderEnabled?: boolean;
  reminderTime?: string;
};

export type UpdateHabitInput = Partial<Omit<Habit, 'id' | 'createdAt' | 'completedDates' | 'streak'>>;
