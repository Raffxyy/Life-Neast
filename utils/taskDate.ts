import { formatRelativeDeadline } from './date';

export function combineDateAndTime(date: Date, time: Date) {
  const nextDate = new Date(date);
  nextDate.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return nextDate;
}

export function formatTaskDeadline(dueAt: string, now = new Date()) {
  return formatRelativeDeadline(dueAt, now);
}
