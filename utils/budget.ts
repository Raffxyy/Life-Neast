import { Budget, BudgetSummary, BudgetUsage } from '@/types/budget';
import { Transaction } from '@/types/finance';

export function getCurrentBudgetPeriod(date = new Date()) {
  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
}

export function formatBudgetPeriod(month: number, year: number) {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

export function shiftBudgetPeriod(month: number, year: number, offset: number) {
  const date = new Date(year, month - 1 + offset, 1);

  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
}

function getTransactionDateParts(value: string) {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateOnly) {
    return {
      month: Number(dateOnly[2]),
      year: Number(dateOnly[1]),
    };
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
}

export function sortBudgets(budgets: Budget[]) {
  return [...budgets].sort((left, right) => {
    if (left.periodYear !== right.periodYear) {
      return right.periodYear - left.periodYear;
    }

    if (left.periodMonth !== right.periodMonth) {
      return right.periodMonth - left.periodMonth;
    }

    return left.category.localeCompare(right.category);
  });
}

export function getBudgetsByPeriod(budgets: Budget[], month: number, year: number) {
  return sortBudgets(
    budgets.filter(
      (budget) => budget.isActive && budget.periodMonth === month && budget.periodYear === year
    )
  );
}

export function getBudgetUsage(
  budget: Budget,
  transactions: Transaction[]
): BudgetUsage {
  const normalizedCategory = budget.category.trim().toLowerCase();
  const usedAmount = transactions
    .filter((transaction) => {
      const parts = getTransactionDateParts(transaction.date || transaction.createdAt);

      return (
        transaction.type === 'expense' &&
        transaction.category.trim().toLowerCase() === normalizedCategory &&
        parts?.month === budget.periodMonth &&
        parts.year === budget.periodYear
      );
    })
    .reduce((total, transaction) => total + transaction.amount, 0);
  const percentage = budget.limitAmount > 0 ? Math.round((usedAmount / budget.limitAmount) * 100) : 0;
  const remainingAmount = budget.limitAmount - usedAmount;
  const status = percentage > 100 ? 'over' : percentage >= 80 ? 'warning' : 'safe';

  return {
    budget,
    usedAmount,
    remainingAmount,
    percentage,
    status,
  };
}

export function getBudgetSummary(
  budgets: Budget[],
  month: number,
  year: number,
  transactions: Transaction[]
): BudgetSummary {
  const periodBudgets = getBudgetsByPeriod(budgets, month, year);
  const items = periodBudgets.map((budget) => getBudgetUsage(budget, transactions));

  return {
    totalBudget: items.reduce((total, item) => total + item.budget.limitAmount, 0),
    totalUsed: items.reduce((total, item) => total + item.usedAmount, 0),
    remainingBudget: items.reduce((total, item) => total + item.remainingAmount, 0),
    overBudgetCount: items.filter((item) => item.status === 'over').length,
    items,
  };
}
