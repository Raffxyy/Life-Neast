import { Habit } from '@/types/habit';

export const DAILY_TARGET_DAYS = [0, 1, 2, 3, 4, 5, 6];

export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function fromDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, amount: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

function getMonday(date = new Date()) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

export function getCurrentWeekDateKeys(date = new Date()) {
  const monday = getMonday(date);
  return Array.from({ length: 7 }, (_, index) => toDateKey(addDays(monday, index)));
}

export function getHabitWeeklyDots(habit: Habit, date = new Date()) {
  const completedSet = new Set(habit.completedDates);
  return getCurrentWeekDateKeys(date).map((dateKey) => completedSet.has(dateKey));
}

export function getHabitWeeklyProgress(habit: Habit, date = new Date()) {
  const days = getHabitWeeklyDots(habit, date);
  const completed = days.filter(Boolean).length;

  return {
    completed,
    days,
    goal: habit.targetDays.length || 7,
  };
}

export function calculateStreak(completedDates: string[], date = new Date()) {
  const completedSet = new Set(completedDates);
  let cursor = new Date(date);
  let streak = 0;

  while (completedSet.has(toDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

export function isHabitCompletedToday(habit: Habit, date = new Date()) {
  return habit.completedDates.includes(toDateKey(date));
}

export function getTodayCompletedCount(habits: Habit[], date = new Date()) {
  return habits.filter((habit) => isHabitCompletedToday(habit, date)).length;
}

export function getBestStreak(habits: Habit[]) {
  return habits.reduce((best, habit) => Math.max(best, habit.streak), 0);
}

export function getTodayProgress(habits: Habit[], date = new Date()) {
  if (habits.length === 0) {
    return 0;
  }

  return Math.round((getTodayCompletedCount(habits, date) / habits.length) * 100);
}

export function createRecentCompletedDates(offsets: number[], date = new Date()) {
  return offsets.map((offset) => toDateKey(addDays(date, offset)));
}

export function normalizeCompletedDates(completedDates: string[]) {
  return [...new Set(completedDates)].sort(
    (left, right) => fromDateKey(left).getTime() - fromDateKey(right).getTime()
  );
}
