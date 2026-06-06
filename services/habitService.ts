import { supabase } from '@/lib/supabase';
import { Habit } from '@/types/habit';

type HabitRow = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string;
  category: string;
  target_days: number[];
  completed_dates: string[];
  streak: number;
  reminder_enabled: boolean | null;
  reminder_time: string | null;
  notification_id: string | null;
  created_at: string;
  updated_at: string | null;
};

const habitColumns =
  'id,user_id,name,description,icon,category,target_days,completed_dates,streak,reminder_enabled,reminder_time,notification_id,created_at,updated_at';

function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    icon: row.icon,
    category: row.category,
    targetDays: row.target_days ?? [],
    completedDates: row.completed_dates ?? [],
    streak: row.streak,
    reminderEnabled: row.reminder_enabled ?? false,
    reminderTime: row.reminder_time ?? '19:00',
    notificationId: row.notification_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toHabitRow(userId: string, habit: Habit): HabitRow {
  return {
    id: habit.id,
    user_id: userId,
    name: habit.name,
    description: habit.description ?? null,
    icon: habit.icon,
    category: habit.category,
    target_days: habit.targetDays,
    completed_dates: habit.completedDates,
    streak: habit.streak,
    reminder_enabled: habit.reminderEnabled,
    reminder_time: habit.reminderTime,
    notification_id: habit.notificationId ?? null,
    created_at: habit.createdAt,
    updated_at: habit.updatedAt ?? habit.createdAt,
  };
}

function toHabitUpdateRow(updates: Partial<Habit>): Partial<HabitRow> {
  const row: Partial<HabitRow> = {};

  if ('name' in updates) {
    row.name = updates.name;
  }

  if ('description' in updates) {
    row.description = updates.description ?? null;
  }

  if ('icon' in updates) {
    row.icon = updates.icon;
  }

  if ('category' in updates) {
    row.category = updates.category;
  }

  if ('targetDays' in updates) {
    row.target_days = updates.targetDays;
  }

  if ('completedDates' in updates) {
    row.completed_dates = updates.completedDates;
  }

  if ('streak' in updates) {
    row.streak = updates.streak;
  }

  if ('reminderEnabled' in updates) {
    row.reminder_enabled = updates.reminderEnabled;
  }

  if ('reminderTime' in updates) {
    row.reminder_time = updates.reminderTime ?? null;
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

function logSupabaseResult(action: string, error: unknown) {
  if (error) {
    console.warn(`[Habits Cloud Sync] ${action} failed`, error);
  }
}

export async function fetchHabits(userId: string) {
  const { data, error } = await supabase
    .from('habits')
    .select(habitColumns)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  logSupabaseResult('fetchHabits', error);

  return {
    data: data ? (data as HabitRow[]).map(toHabit) : null,
    error,
  };
}

export async function upsertHabit(userId: string, habit: Habit) {
  const payload = toHabitRow(userId, habit);

  const { data, error } = await supabase
    .from('habits')
    .upsert(payload, { onConflict: 'id' })
    .select(habitColumns)
    .single();

  logSupabaseResult('upsertHabit', error);

  return {
    data: data ? toHabit(data as HabitRow) : null,
    error,
  };
}

export async function updateHabitCloud(habitId: string, updates: Partial<Habit>) {
  const payload = toHabitUpdateRow(updates);

  const { data, error } = await supabase
    .from('habits')
    .update(payload)
    .eq('id', habitId)
    .select(habitColumns)
    .single();

  logSupabaseResult('updateHabitCloud', error);

  return {
    data: data ? toHabit(data as HabitRow) : null,
    error,
  };
}

export async function deleteHabitCloud(habitId: string) {
  const result = await supabase.from('habits').delete().eq('id', habitId);
  logSupabaseResult('deleteHabitCloud', result.error);

  return result;
}
