import { supabase } from '@/lib/supabase';
import { Budget } from '@/types/budget';

type BudgetRow = {
  id: string;
  user_id: string;
  category: string;
  limit_amount: number | string;
  period_month: number;
  period_year: number;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
};

const budgetColumns =
  'id,user_id,category,limit_amount,period_month,period_year,is_active,created_at,updated_at';

function toBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    limitAmount: Number(row.limit_amount),
    periodMonth: row.period_month,
    periodYear: row.period_year,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toBudgetRow(userId: string, budget: Budget): BudgetRow {
  return {
    id: budget.id,
    user_id: userId,
    category: budget.category,
    limit_amount: budget.limitAmount,
    period_month: budget.periodMonth,
    period_year: budget.periodYear,
    is_active: budget.isActive,
    created_at: budget.createdAt,
    updated_at: budget.updatedAt ?? budget.createdAt,
  };
}

function toBudgetUpdateRow(updates: Partial<Budget>): Partial<BudgetRow> {
  const row: Partial<BudgetRow> = {};

  if ('category' in updates) {
    row.category = updates.category;
  }

  if ('limitAmount' in updates) {
    row.limit_amount = updates.limitAmount;
  }

  if ('periodMonth' in updates) {
    row.period_month = updates.periodMonth;
  }

  if ('periodYear' in updates) {
    row.period_year = updates.periodYear;
  }

  if ('isActive' in updates) {
    row.is_active = updates.isActive;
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
    console.warn(`[Budget Cloud Sync] ${action} failed`, error);
  }
}

export async function fetchBudgets(userId: string) {
  const { data, error } = await supabase
    .from('budgets')
    .select(budgetColumns)
    .eq('user_id', userId)
    .order('period_year', { ascending: false })
    .order('period_month', { ascending: false })
    .order('category', { ascending: true });

  logSupabaseResult('fetchBudgets', error);

  return {
    data: data ? (data as BudgetRow[]).map(toBudget) : null,
    error,
  };
}

export async function upsertBudget(userId: string, budget: Budget) {
  const payload = toBudgetRow(userId, budget);

  const { data, error } = await supabase
    .from('budgets')
    .upsert(payload, { onConflict: 'id' })
    .select(budgetColumns)
    .single();

  logSupabaseResult('upsertBudget', error);

  return {
    data: data ? toBudget(data as BudgetRow) : null,
    error,
  };
}

export async function updateBudgetCloud(budgetId: string, updates: Partial<Budget>) {
  const payload = toBudgetUpdateRow(updates);

  const { data, error } = await supabase
    .from('budgets')
    .update(payload)
    .eq('id', budgetId)
    .select(budgetColumns)
    .single();

  logSupabaseResult('updateBudgetCloud', error);

  return {
    data: data ? toBudget(data as BudgetRow) : null,
    error,
  };
}

export async function deleteBudgetCloud(budgetId: string) {
  const result = await supabase.from('budgets').delete().eq('id', budgetId);
  logSupabaseResult('deleteBudgetCloud', result.error);

  return result;
}
