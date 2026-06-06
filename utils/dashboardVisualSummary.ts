import { Budget } from '@/types/budget';
import { Transaction } from '@/types/finance';
import { Goal } from '@/types/goal';
import { Habit } from '@/types/habit';
import { Journal } from '@/types/journal';
import { Task } from '@/types/task';
import { getGoalProgress, sortGoals } from '@/utils/goal';
import { getTodayCompletedCount, getTodayProgress } from '@/utils/habit';
import { getBudgetSummary, getCurrentBudgetPeriod } from '@/utils/budget';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type DashboardVisualSummary = {
  cashflow: {
    days: {
      key: string;
      label: string;
      income: number;
      expense: number;
      net: number;
    }[];
    totalIncome: number;
    totalExpense: number;
    netCashflow: number;
  };
  budgets: {
    totalBudget: number;
    totalUsed: number;
    remainingBudget: number;
    overBudgetCount: number;
    warningBudgetCount: number;
    categoryCount: number;
  };
  tasks: {
    totalThisWeek: number;
    completedThisWeek: number;
    activeCount: number;
    completionRate: number;
  };
  habits: {
    days: {
      key: string;
      label: string;
      completed: number;
    }[];
    totalCompletions: number;
    todayProgress: number;
  };
  goals: {
    activeGoals: {
      id: string;
      title: string;
      currentValue: number;
      targetValue: number;
      progressPercent: number;
    }[];
  };
  journals: {
    latestMood?: string;
    latestTitle?: string;
    journalCount: number;
    moodSummary: Record<string, number>;
  };
};

function startOfDay(date: Date) {
  const nextDate = new Date(date);
  nextDate.setHours(0, 0, 0, 0);
  return nextDate;
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateKey(value?: string) {
  if (!value) {
    return undefined;
  }

  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateOnly) {
    return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`;
  }

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? toDateKey(date) : undefined;
}

function getLastSevenDays(now = new Date()) {
  const today = startOfDay(now);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getTime() - (6 - index) * DAY_IN_MS);
    return {
      date,
      key: toDateKey(date),
      label: date.toLocaleDateString('id-ID', { weekday: 'short' }),
    };
  });
}

function getCashflowSummary(transactions: Transaction[], days: ReturnType<typeof getLastSevenDays>) {
  const dayMap = new Map(
    days.map((day) => [
      day.key,
      {
        key: day.key,
        label: day.label,
        income: 0,
        expense: 0,
        net: 0,
      },
    ])
  );

  transactions.forEach((transaction) => {
    const key = getDateKey(transaction.date || transaction.createdAt);
    const day = key ? dayMap.get(key) : undefined;

    if (!day) {
      return;
    }

    if (transaction.type === 'income') {
      day.income += transaction.amount;
    } else {
      day.expense += transaction.amount;
    }

    day.net = day.income - day.expense;
  });

  const cashflowDays = Array.from(dayMap.values());

  return {
    days: cashflowDays,
    totalIncome: cashflowDays.reduce((total, day) => total + day.income, 0),
    totalExpense: cashflowDays.reduce((total, day) => total + day.expense, 0),
    netCashflow: cashflowDays.reduce((total, day) => total + day.net, 0),
  };
}

function getBudgetInsightSummary(budgets: Budget[], transactions: Transaction[]) {
  const period = getCurrentBudgetPeriod();
  const summary = getBudgetSummary(budgets, period.month, period.year, transactions);

  return {
    totalBudget: summary.totalBudget,
    totalUsed: summary.totalUsed,
    remainingBudget: summary.remainingBudget,
    overBudgetCount: summary.overBudgetCount,
    warningBudgetCount: summary.items.filter((item) => item.status === 'warning').length,
    categoryCount: summary.items.length,
  };
}

function getTaskSummary(tasks: Task[], dayKeys: Set<string>) {
  const weeklyTasks = tasks.filter((task) => {
    const key = getDateKey(task.dueAt || task.createdAt);
    return key ? dayKeys.has(key) : false;
  });
  const completedTasks = weeklyTasks.filter((task) => task.completed);
  const activeCount = tasks.filter((task) => !task.completed).length;

  return {
    totalThisWeek: weeklyTasks.length,
    completedThisWeek: completedTasks.length,
    activeCount,
    completionRate:
      weeklyTasks.length > 0 ? Math.round((completedTasks.length / weeklyTasks.length) * 100) : 0,
  };
}

function getHabitSummary(habits: Habit[], days: ReturnType<typeof getLastSevenDays>) {
  const habitDays = days.map((day) => ({
    key: day.key,
    label: day.label,
    completed: habits.reduce(
      (total, habit) => total + (habit.completedDates.includes(day.key) ? 1 : 0),
      0
    ),
  }));

  return {
    days: habitDays,
    totalCompletions: habitDays.reduce((total, day) => total + day.completed, 0),
    todayProgress: getTodayProgress(habits),
    todayCompleted: getTodayCompletedCount(habits),
  };
}

function getGoalSummary(goals: Goal[]) {
  return {
    activeGoals: sortGoals(goals.filter((goal) => goal.status === 'active'))
      .slice(0, 3)
      .map((goal) => ({
        id: goal.id,
        title: goal.title,
        currentValue: goal.currentValue,
        targetValue: goal.targetValue,
        progressPercent: getGoalProgress(goal),
      })),
  };
}

function getJournalSummary(journals: Journal[], dayKeys: Set<string>) {
  const weeklyJournals = journals
    .filter((journal) => {
      const key = getDateKey(journal.date);
      return key ? dayKeys.has(key) : false;
    })
    .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime());
  const latestJournal = weeklyJournals[0];

  return {
    latestMood: latestJournal ? `${latestJournal.moodEmoji} ${latestJournal.mood}` : undefined,
    latestTitle: latestJournal?.title,
    journalCount: weeklyJournals.length,
    moodSummary: weeklyJournals.reduce<Record<string, number>>((summary, journal) => {
      summary[journal.mood] = (summary[journal.mood] ?? 0) + 1;
      return summary;
    }, {}),
  };
}

export function buildDashboardVisualSummary({
  goals,
  budgets,
  habits,
  journals,
  tasks,
  transactions,
}: {
  tasks: Task[];
  transactions: Transaction[];
  budgets: Budget[];
  habits: Habit[];
  goals: Goal[];
  journals: Journal[];
}): DashboardVisualSummary {
  const days = getLastSevenDays();
  const dayKeys = new Set(days.map((day) => day.key));

  return {
    cashflow: getCashflowSummary(transactions, days),
    budgets: getBudgetInsightSummary(budgets, transactions),
    tasks: getTaskSummary(tasks, dayKeys),
    habits: getHabitSummary(habits, days),
    goals: getGoalSummary(goals),
    journals: getJournalSummary(journals, dayKeys),
  };
}
