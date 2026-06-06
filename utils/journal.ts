import { Journal, JournalMood } from '@/types/journal';
import { formatWeekdayDate } from './date';

export const JOURNAL_QUICK_TAGS = ['Produktif', 'Santai', 'Belajar', 'Capek', 'Senang'];

export const JOURNAL_MOODS: { emoji: string; label: string; value: JournalMood }[] = [
  { emoji: '😔', label: 'Buruk', value: 'bad' },
  { emoji: '😐', label: 'Biasa', value: 'normal' },
  { emoji: '😊', label: 'Baik', value: 'good' },
  { emoji: '😄', label: 'Senang', value: 'happy' },
  { emoji: '🤩', label: 'Semangat', value: 'excited' },
];

export function getMoodEmoji(mood: JournalMood) {
  return JOURNAL_MOODS.find((option) => option.value === mood)?.emoji ?? '😊';
}

export function getMoodLabel(mood: JournalMood) {
  return JOURNAL_MOODS.find((option) => option.value === mood)?.label ?? 'Baik';
}

export function isSameJournalDay(leftDate: string, rightDate = new Date()) {
  const left = new Date(leftDate);

  return (
    left.getFullYear() === rightDate.getFullYear() &&
    left.getMonth() === rightDate.getMonth() &&
    left.getDate() === rightDate.getDate()
  );
}

export function sortJournals(journals: Journal[]) {
  return [...journals].sort((left, right) => {
    const leftTime = new Date(left.date || left.createdAt).getTime();
    const rightTime = new Date(right.date || right.createdAt).getTime();

    if (leftTime !== rightTime) {
      return rightTime - leftTime;
    }

    return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
  });
}

export function getTodayJournal(journals: Journal[], date = new Date()) {
  return sortJournals(journals).find((journal) => isSameJournalDay(journal.date, date));
}

export function getMoodSummary(journals: Journal[]) {
  return journals.reduce<Record<JournalMood, number>>(
    (summary, journal) => {
      summary[journal.mood] += 1;
      return summary;
    },
    {
      bad: 0,
      normal: 0,
      good: 0,
      happy: 0,
      excited: 0,
    }
  );
}

export function formatJournalDate(date: string, options?: { withYear?: boolean }) {
  return formatWeekdayDate(date, { withYear: options?.withYear });
}

export function formatJournalShortDate(date: string) {
  return formatWeekdayDate(date, { short: true });
}
