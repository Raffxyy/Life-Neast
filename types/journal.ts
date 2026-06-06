export type JournalMood = 'bad' | 'normal' | 'good' | 'happy' | 'excited';

export type Journal = {
  id: string;
  title: string;
  content: string;
  mood: JournalMood;
  moodEmoji: string;
  tags: string[];
  date: string;
  createdAt: string;
  updatedAt?: string;
};

export type NewJournalInput = {
  title: string;
  content: string;
  mood: JournalMood;
  moodEmoji: string;
  tags: string[];
  date: string;
};

export type UpdateJournalInput = Partial<NewJournalInput>;
