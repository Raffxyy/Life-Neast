import { supabase } from '@/lib/supabase';
import { Task, TaskPriority } from '@/types/task';

type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  category: string;
  due_at: string;
  completed: boolean;
  completed_at: string | null;
  reminder_enabled: boolean | null;
  reminder_minutes_before: number | null;
  notification_id: string | null;
  created_at: string;
  updated_at: string | null;
};

const taskColumns =
  'id,user_id,title,description,priority,category,due_at,completed,completed_at,reminder_enabled,reminder_minutes_before,notification_id,created_at,updated_at';

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    priority: row.priority,
    category: row.category,
    dueAt: row.due_at,
    completed: row.completed,
    completedAt: row.completed_at ?? undefined,
    reminderEnabled: row.reminder_enabled ?? true,
    reminderMinutesBefore: row.reminder_minutes_before ?? 15,
    notificationId: row.notification_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toTaskRow(userId: string, task: Task): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description ?? null,
    priority: task.priority,
    category: task.category,
    due_at: task.dueAt,
    completed: task.completed,
    completed_at: task.completedAt ?? null,
    reminder_enabled: task.reminderEnabled,
    reminder_minutes_before: task.reminderMinutesBefore,
    notification_id: task.notificationId ?? null,
    created_at: task.createdAt,
    updated_at: task.updatedAt ?? task.createdAt,
  };
}

function logSupabaseResult(action: string, error: unknown) {
  if (error) {
    console.warn(`[Tasks Cloud Sync] ${action} failed`, error);
  }
}

function toTaskUpdateRow(updates: Partial<Task>): Partial<TaskRow> {
  const row: Partial<TaskRow> = {};

  if ('title' in updates) {
    row.title = updates.title;
  }

  if ('description' in updates) {
    row.description = updates.description ?? null;
  }

  if ('priority' in updates) {
    row.priority = updates.priority;
  }

  if ('category' in updates) {
    row.category = updates.category;
  }

  if ('dueAt' in updates) {
    row.due_at = updates.dueAt;
  }

  if ('completed' in updates) {
    row.completed = updates.completed;
  }

  if ('completedAt' in updates) {
    row.completed_at = updates.completedAt ?? null;
  }

  if ('reminderEnabled' in updates) {
    row.reminder_enabled = updates.reminderEnabled;
  }

  if ('reminderMinutesBefore' in updates) {
    row.reminder_minutes_before = updates.reminderMinutesBefore;
  }

  if ('notificationId' in updates) {
    row.notification_id = updates.notificationId ?? null;
  }

  if ('createdAt' in updates) {
    row.created_at = updates.createdAt;
  }

  if ('updatedAt' in updates) {
    row.updated_at = updates.updatedAt ?? null;
  }

  return row;
}

export async function fetchTasks(userId: string) {
  const { data, error } = await supabase
    .from('tasks')
    .select(taskColumns)
    .eq('user_id', userId)
    .order('due_at', { ascending: true });

  logSupabaseResult('fetchTasks', error);

  return {
    data: data ? (data as TaskRow[]).map(toTask) : null,
    error,
  };
}

export async function upsertTask(userId: string, task: Task) {
  const payload = toTaskRow(userId, task);

  const { data, error } = await supabase
    .from('tasks')
    .upsert(payload, { onConflict: 'id' })
    .select(taskColumns)
    .single();

  logSupabaseResult('upsertTask', error);

  return {
    data: data ? toTask(data as TaskRow) : null,
    error,
  };
}

export async function updateTaskCloud(taskId: string, updates: Partial<Task>) {
  const payload = toTaskUpdateRow(updates);

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', taskId)
    .select(taskColumns)
    .single();

  logSupabaseResult('updateTaskCloud', error);

  return {
    data: data ? toTask(data as TaskRow) : null,
    error,
  };
}

export async function deleteTaskCloud(taskId: string) {
  const result = await supabase.from('tasks').delete().eq('id', taskId);
  logSupabaseResult('deleteTaskCloud', result.error);

  return result;
}
