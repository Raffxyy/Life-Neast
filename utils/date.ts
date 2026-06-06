export function addDays(date: Date, amount: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

export function isSameDate(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function formatDate(date: string | Date, options?: { withYear?: boolean; short?: boolean }) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: options?.short ? 'short' : 'long',
    ...(options?.withYear ? { year: 'numeric' } : {}),
  }).format(new Date(date));
}

export function formatWeekdayDate(date: string | Date, options?: { withYear?: boolean; short?: boolean }) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: options?.short ? 'short' : 'long',
    weekday: 'long',
    ...(options?.withYear ? { year: 'numeric' } : {}),
  }).format(new Date(date));
}

export function formatTime(date: string | Date) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date, options?: { withYear?: boolean }) {
  return `${formatDate(date, { short: true, withYear: options?.withYear })}, ${formatTime(date)}`;
}

export function formatRelativeDeadline(dueAt: string, now = new Date()) {
  const dueDate = new Date(dueAt);
  const time = formatTime(dueDate);

  if (dueDate.getTime() < now.getTime()) {
    return `Terlambat, ${time}`;
  }

  if (isSameDate(dueDate, now)) {
    return `Hari ini, ${time}`;
  }

  if (isSameDate(dueDate, addDays(now, 1))) {
    return `Besok, ${time}`;
  }

  return formatDateTime(dueDate);
}
