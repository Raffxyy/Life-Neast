import { Goal, GoalStatus, GoalType } from '@/types/goal';
import { formatDate } from './date';
import { formatCompactCurrency, formatCurrency } from './finance';

export function getGoalProgress(goal: Pick<Goal, 'targetValue' | 'currentValue'>) {
  if (goal.targetValue <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(Math.round((goal.currentValue / goal.targetValue) * 100), 100));
}

export function getGoalStatusFromProgress(
  goal: Pick<Goal, 'targetValue' | 'currentValue' | 'status'>
): GoalStatus {
  if (goal.status === 'archived') {
    return 'archived';
  }

  return goal.targetValue > 0 && goal.currentValue >= goal.targetValue ? 'completed' : 'active';
}

export function formatGoalValue(value: number, type: GoalType, compact = false) {
  if (type === 'money') {
    return compact ? formatCompactCurrency(value) : formatCurrency(value);
  }

  if (type === 'percent') {
    return `${value}%`;
  }

  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value);
}

export function formatGoalDeadline(deadline?: string) {
  if (!deadline) {
    return 'Tanpa deadline';
  }

  return formatDate(deadline, { short: true, withYear: true });
}

export function sortGoals(goals: Goal[]) {
  const statusOrder: Record<GoalStatus, number> = {
    active: 0,
    completed: 1,
    archived: 2,
  };

  return [...goals].sort((left, right) => {
    const statusDiff = statusOrder[left.status] - statusOrder[right.status];

    if (statusDiff !== 0) {
      return statusDiff;
    }

    const leftDeadline = left.deadline ? new Date(left.deadline).getTime() : Number.MAX_SAFE_INTEGER;
    const rightDeadline = right.deadline
      ? new Date(right.deadline).getTime()
      : Number.MAX_SAFE_INTEGER;

    if (leftDeadline !== rightDeadline) {
      return leftDeadline - rightDeadline;
    }

    return new Date(right.updatedAt ?? right.createdAt).getTime() -
      new Date(left.updatedAt ?? left.createdAt).getTime();
  });
}
