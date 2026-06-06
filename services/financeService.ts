import { supabase } from '@/lib/supabase';
import { Transaction, TransactionType } from '@/types/finance';

type TransactionRow = {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  note: string | null;
  date: string;
  created_at: string;
  updated_at: string | null;
};

const transactionColumns =
  'id,user_id,title,amount,type,category,note,date,created_at,updated_at';

function toTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    note: row.note ?? undefined,
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toTransactionRow(userId: string, transaction: Transaction): TransactionRow {
  return {
    id: transaction.id,
    user_id: userId,
    title: transaction.title,
    amount: transaction.amount,
    type: transaction.type,
    category: transaction.category,
    note: transaction.note ?? null,
    date: transaction.date,
    created_at: transaction.createdAt,
    updated_at: transaction.updatedAt ?? transaction.createdAt,
  };
}

function toTransactionUpdateRow(updates: Partial<Transaction>): Partial<TransactionRow> {
  const row: Partial<TransactionRow> = {};

  if ('title' in updates) {
    row.title = updates.title;
  }

  if ('amount' in updates) {
    row.amount = updates.amount;
  }

  if ('type' in updates) {
    row.type = updates.type;
  }

  if ('category' in updates) {
    row.category = updates.category;
  }

  if ('note' in updates) {
    row.note = updates.note ?? null;
  }

  if ('date' in updates) {
    row.date = updates.date;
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
    console.warn(`[Finance Cloud Sync] ${action} failed`, error);
  }
}

export async function fetchTransactions(userId: string) {
  const { data, error } = await supabase
    .from('transactions')
    .select(transactionColumns)
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  logSupabaseResult('fetchTransactions', error);

  return {
    data: data ? (data as TransactionRow[]).map(toTransaction) : null,
    error,
  };
}

export async function upsertTransaction(userId: string, transaction: Transaction) {
  const payload = toTransactionRow(userId, transaction);

  const { data, error } = await supabase
    .from('transactions')
    .upsert(payload, { onConflict: 'id' })
    .select(transactionColumns)
    .single();

  logSupabaseResult('upsertTransaction', error);

  return {
    data: data ? toTransaction(data as TransactionRow) : null,
    error,
  };
}

export async function updateTransactionCloud(
  transactionId: string,
  updates: Partial<Transaction>
) {
  const payload = toTransactionUpdateRow(updates);

  const { data, error } = await supabase
    .from('transactions')
    .update(payload)
    .eq('id', transactionId)
    .select(transactionColumns)
    .single();

  logSupabaseResult('updateTransactionCloud', error);

  return {
    data: data ? toTransaction(data as TransactionRow) : null,
    error,
  };
}

export async function deleteTransactionCloud(transactionId: string) {
  const result = await supabase.from('transactions').delete().eq('id', transactionId);
  logSupabaseResult('deleteTransactionCloud', result.error);

  return result;
}
