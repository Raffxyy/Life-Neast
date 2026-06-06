import { formatDate } from './date';

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactCurrency(amount: number) {
  const absoluteAmount = Math.abs(amount);

  if (absoluteAmount >= 1000000) {
    return `${amount < 0 ? '-' : ''}${(absoluteAmount / 1000000).toFixed(1)}jt`;
  }

  if (absoluteAmount >= 1000) {
    return `${amount < 0 ? '-' : ''}${Math.round(absoluteAmount / 1000)}rb`;
  }

  return String(amount);
}

export function formatTransactionDate(date: string) {
  return formatDate(date, { short: true, withYear: true });
}
