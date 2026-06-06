import { supabase } from '@/lib/supabase';
import { Goal, GoalStatus, GoalType } from '@/types/goal';

type GoalRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  type: GoalType;
  target_value: number | string;
  current_value: number | string;
  deadline: string | null;
  status: GoalStatus;
  reminder_enabled: boolean | null;
  reminder_frequency: Goal['reminderFrequency'] | null;
  reminder_day: number | null;
  reminder_date: number | null;
  reminder_time: string | null;
  notification_id: string | null;
  created_at: string;
  updated_at: string | null;
};

const goalColumns =
  'id,user_id,title,description,category,type,target_value,current_value,deadline,status,reminder_enabled,reminder_frequency,reminder_day,reminder_date,reminder_time,notification_id,created_at,updated_at';

function toGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    type: row.type,
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    deadline: row.deadline ?? undefined,
    status: row.status,
    reminderEnabled: row.reminder_enabled ?? false,
    reminderFrequency: row.reminder_frequency ?? 'weekly',
    reminderDay: row.reminder_day ?? 5,
    reminderDate: row.reminder_date ?? 1,
    reminderTime: row.reminder_time ?? '19:00',
    notificationId: row.notification_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toGoalRow(userId: string, goal: Goal): GoalRow {
  return {
    id: goal.id,
    user_id: userId,
    title: goal.title,
    description: goal.description ?? null,
    category: goal.category,
    type: goal.type,
    target_value: goal.targetValue,
    current_value: goal.currentValue,
    deadline: goal.deadline ?? null,
    status: goal.status,
    reminder_enabled: goal.reminderEnabled,
    reminder_frequency: goal.reminderFrequency,
    reminder_day: goal.reminderDay ?? null,
    reminder_date: goal.reminderDate ?? null,
    reminder_time: goal.reminderTime,
    notification_id: goal.notificationId ?? null,
    created_at: goal.createdAt,
    updated_at: goal.updatedAt ?? goal.createdAt,
  };
}

function toGoalUpdateRow(updates: Partial<Goal>): Partial<GoalRow> {
  const row: Partial<GoalRow> = {};

  if ('title' in updates) {
    row.title = updates.title;
  }

  if ('description' in updates) {
    row.description = updates.description ?? null;
  }

  if ('category' in updates) {
    row.category = updates.category;
  }

  if ('type' in updates) {
    row.type = updates.type;
  }

  if ('targetValue' in updates) {
    row.target_value = updates.targetValue;
  }

  if ('currentValue' in updates) {
    row.current_value = updates.currentValue;
  }

  if ('deadline' in updates) {
    row.deadline = updates.deadline ?? null;
  }

  if ('status' in updates) {
    row.status = updates.status;
  }

  if ('reminderEnabled' in updates) {
    row.reminder_enabled = updates.reminderEnabled;
  }

  if ('reminderFrequency' in updates) {
    row.reminder_frequency = updates.reminderFrequency ?? null;
  }

  if ('reminderDay' in updates) {
    row.reminder_day = updates.reminderDay ?? null;
  }

  if ('reminderDate' in updates) {
    row.reminder_date = updates.reminderDate ?? null;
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
    console.warn(`[Goals Cloud Sync] ${action} failed`, error);
  }
}

export async function fetchGoals(userId: string) {
  const { data, error } = await supabase
    .from('goals')
    .select(goalColumns)
    .eq('user_id', userId)
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('updated_at', { ascending: false });

  logSupabaseResult('fetchGoals', error);

  return {
    data: data ? (data as GoalRow[]).map(toGoal) : null,
    error,
  };
}

export async function upsertGoal(userId: string, goal: Goal) {
  const payload = toGoalRow(userId, goal);

  const { data, error } = await supabase
    .from('goals')
    .upsert(payload, { onConflict: 'id' })
    .select(goalColumns)
    .single();

  logSupabaseResult('upsertGoal', error);

  return {
    data: data ? toGoal(data as GoalRow) : null,
    error,
  };
}

export async function updateGoalCloud(goalId: string, updates: Partial<Goal>) {
  const payload = toGoalUpdateRow(updates);

  const { data, error } = await supabase
    .from('goals')
    .update(payload)
    .eq('id', goalId)
    .select(goalColumns)
    .single();

  logSupabaseResult('updateGoalCloud', error);

  return {
    data: data ? toGoal(data as GoalRow) : null,
    error,
  };
}

export async function deleteGoalCloud(goalId: string) {
  const result = await supabase.from('goals').delete().eq('id', goalId);
  logSupabaseResult('deleteGoalCloud', result.error);

  return result;
}
