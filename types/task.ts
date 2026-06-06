export type TaskPriority = 'high' | 'medium' | 'low';

export type Task = {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  category: string;
  dueAt: string;
  completed: boolean;
  completedAt?: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  notificationId?: string;
  createdAt: string;
  updatedAt?: string;
};

export type NewTaskInput = {
  title: string;
  description?: string;
  priority: TaskPriority;
  category: string;
  dueAt: string;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
};

export type UpdateTaskInput = Partial<Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>>;
