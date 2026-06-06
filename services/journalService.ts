import { supabase } from '@/lib/supabase';
import { Journal, JournalMood } from '@/types/journal';

type JournalRow = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood: JournalMood;
  mood_emoji: string;
  tags: string[];
  date: string;
  created_at: string;
  updated_at: string | null;
};

const journalColumns =
  'id,user_id,title,content,mood,mood_emoji,tags,date,created_at,updated_at';

function toJournal(row: JournalRow): Journal {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    mood: row.mood,
    moodEmoji: row.mood_emoji,
    tags: row.tags ?? [],
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function toJournalRow(userId: string, journal: Journal): JournalRow {
  return {
    id: journal.id,
    user_id: userId,
    title: journal.title,
    content: journal.content,
    mood: journal.mood,
    mood_emoji: journal.moodEmoji,
    tags: journal.tags,
    date: journal.date,
    created_at: journal.createdAt,
    updated_at: journal.updatedAt ?? journal.createdAt,
  };
}

function toJournalUpdateRow(updates: Partial<Journal>): Partial<JournalRow> {
  const row: Partial<JournalRow> = {};

  if ('title' in updates) {
    row.title = updates.title;
  }

  if ('content' in updates) {
    row.content = updates.content;
  }

  if ('mood' in updates) {
    row.mood = updates.mood;
  }

  if ('moodEmoji' in updates) {
    row.mood_emoji = updates.moodEmoji;
  }

  if ('tags' in updates) {
    row.tags = updates.tags;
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
    console.warn(`[Journal Cloud Sync] ${action} failed`, error);
  }
}

export async function fetchJournals(userId: string) {
  const { data, error } = await supabase
    .from('journals')
    .select(journalColumns)
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  logSupabaseResult('fetchJournals', error);

  return {
    data: data ? (data as JournalRow[]).map(toJournal) : null,
    error,
  };
}

export async function upsertJournal(userId: string, journal: Journal) {
  const payload = toJournalRow(userId, journal);

  const { data, error } = await supabase
    .from('journals')
    .upsert(payload, { onConflict: 'id' })
    .select(journalColumns)
    .single();

  logSupabaseResult('upsertJournal', error);

  return {
    data: data ? toJournal(data as JournalRow) : null,
    error,
  };
}

export async function updateJournalCloud(journalId: string, updates: Partial<Journal>) {
  const payload = toJournalUpdateRow(updates);

  const { data, error } = await supabase
    .from('journals')
    .update(payload)
    .eq('id', journalId)
    .select(journalColumns)
    .single();

  logSupabaseResult('updateJournalCloud', error);

  return {
    data: data ? toJournal(data as JournalRow) : null,
    error,
  };
}

export async function deleteJournalCloud(journalId: string) {
  const result = await supabase.from('journals').delete().eq('id', journalId);
  logSupabaseResult('deleteJournalCloud', result.error);

  return result;
}
