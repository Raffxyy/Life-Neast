import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { ComponentProps, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DailyBriefingCard } from '@/components/cards/daily-briefing-card';
import { ProgressCard } from '@/components/cards/progress-card';
import { SummaryCard } from '@/components/cards/summary-card';
import { TaskPreviewCard } from '@/components/cards/task-preview-card';
import { DashboardVisualSection } from '@/components/analytics/dashboard-visual-section';
import { JournalCard } from '@/components/journal/journal-card';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ThemeColors } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useBudgetStore } from '@/store/budgetStore';
import { useFinanceStore } from '@/store/financeStore';
import { useGoalStore } from '@/store/goalStore';
import { useHabitStore } from '@/store/habitStore';
import { useJournalStore } from '@/store/journalStore';
import { useTaskStore } from '@/store/taskStore';
import { useAppTheme } from '@/store/themeStore';
import { Transaction } from '@/types/finance';
import { Goal } from '@/types/goal';
import { Habit } from '@/types/habit';
import { Task } from '@/types/task';
import { formatWeekdayDate, isSameDate } from '@/utils/date';
import { formatCompactCurrency, formatCurrency, formatTransactionDate } from '@/utils/finance';
import { formatGoalDeadline, formatGoalValue, getGoalProgress, sortGoals } from '@/utils/goal';
import { getBudgetSummary, getCurrentBudgetPeriod } from '@/utils/budget';
import {
  getHabitWeeklyProgress,
  getTodayCompletedCount,
  getTodayProgress,
  isHabitCompletedToday,
} from '@/utils/habit';
import { formatJournalDate, getMoodLabel, getTodayJournal } from '@/utils/journal';
import { formatTaskDeadline } from '@/utils/taskDate';
import { buildDashboardVisualSummary } from '@/utils/dashboardVisualSummary';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

function formatToday() {
  return formatWeekdayDate(new Date(), { withYear: true });
}

function isDueTodayOrOverdue(task: Task, now = new Date()) {
  const dueDate = new Date(task.dueAt);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  return !task.completed && dueDate.getTime() <= endOfToday.getTime();
}

function sortActiveTasks(tasks: Task[]) {
  return [...tasks]
    .filter((task) => !task.completed)
    .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime());
}

function sortTransactions(transactions: Transaction[]) {
  return [...transactions].sort((left, right) => {
    const leftTime = new Date(left.date || left.createdAt).getTime();
    const rightTime = new Date(right.date || right.createdAt).getTime();

    if (leftTime !== rightTime) {
      return rightTime - leftTime;
    }

    return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
  });
}

function getOverallGoalProgress(goals: Goal[]) {
  if (goals.length === 0) {
    return 0;
  }

  const totalProgress = goals.reduce((total, goal) => total + getGoalProgress(goal), 0);
  return Math.round(totalProgress / goals.length);
}

function getTotalIncome(transactions: Transaction[]) {
  return transactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function getTotalExpense(transactions: Transaction[]) {
  return transactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function buildBriefing({
  activeTasks,
  habitProgress,
  totalExpense,
  totalIncome,
}: {
  activeTasks: Task[];
  habitProgress: number;
  totalExpense: number;
  totalIncome: number;
}) {
  const messages: string[] = [];
  const nearestTask = activeTasks[0];

  if (nearestTask) {
    messages.push(
      `Kamu punya ${activeTasks.length} tugas aktif hari ini. Prioritas terdekat: ${nearestTask.title}.`
    );
  } else {
    messages.push('Tidak ada tugas aktif hari ini. Waktunya santai atau bangun habit baru.');
  }

  if (habitProgress < 100) {
    messages.push('Masih ada habit yang belum selesai hari ini.');
  }

  if (totalExpense > totalIncome) {
    messages.push('Pengeluaran kamu sedang lebih besar dari pemasukan.');
  }

  return messages.join(' ');
}

function getPriorityTaskTime(task: Task) {
  return formatTaskDeadline(task.dueAt);
}

function InfoRow({
  accentColor,
  detail,
  icon,
  title,
  value,
}: {
  accentColor: string;
  detail: string;
  icon: MaterialIconName;
  title: string;
  value: string;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.infoRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.infoIcon, { backgroundColor: colors.cardSecondary }]}>
        <MaterialIcons name={icon} size={18} color={accentColor} />
      </View>
      <View style={styles.infoContent}>
        <Text style={[styles.infoTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.infoDetail, { color: colors.textSecondary }]}>{detail}</Text>
      </View>
      <Text style={[styles.infoValue, { color: accentColor }]}>{value}</Text>
    </View>
  );
}

function getHabitDetail(habit: Habit) {
  const progress = getHabitWeeklyProgress(habit);
  return `${habit.category} • ${progress.completed}/${progress.goal} minggu ini`;
}

function getTransactionAccent(colors: ThemeColors, transaction?: Transaction) {
  if (!transaction) {
    return colors.primary;
  }

  return transaction.type === 'income' ? colors.success : colors.danger;
}

function getLatestSyncTime(syncTimes: (string | null)[]) {
  const timestamps = syncTimes
    .map((syncTime) => (syncTime ? new Date(syncTime).getTime() : 0))
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > 0);

  if (timestamps.length === 0) {
    return null;
  }

  return new Date(Math.max(...timestamps));
}

function formatSyncTime(syncTime: Date | null) {
  if (!syncTime) {
    return 'Menunggu sync';
  }

  return `Terakhir ${syncTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function SyncStatusPill({
  error,
  isSyncing,
  lastSyncedAt,
}: {
  error: string | null;
  isSyncing: boolean;
  lastSyncedAt: Date | null;
}) {
  const { colors } = useAppTheme();
  const statusColor = error ? colors.danger : isSyncing ? colors.warning : colors.success;
  const icon: MaterialIconName = error ? 'error-outline' : isSyncing ? 'sync' : 'cloud-done';
  const label = error ? 'Gagal sync' : isSyncing ? 'Menyinkronkan...' : 'Tersinkron';
  const detail = error ? error : formatSyncTime(lastSyncedAt);

  return (
    <View
      style={[
        styles.syncPill,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}>
      <View style={[styles.syncIconWrap, { backgroundColor: colors.cardSecondary }]}>
        <MaterialIcons name={icon} size={16} color={statusColor} />
      </View>
      <View style={styles.syncTextWrap}>
        <Text style={[styles.syncLabel, { color: statusColor }]}>{label}</Text>
        <Text numberOfLines={1} style={[styles.syncDetail, { color: colors.textSecondary }]}>
          {detail}
        </Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const tasks = useTaskStore((state) => state.tasks);
  const tasksIsSyncing = useTaskStore((state) => state.isSyncing);
  const tasksSyncError = useTaskStore((state) => state.syncError);
  const tasksLastSyncedAt = useTaskStore((state) => state.lastSyncedAt);
  const transactions = useFinanceStore((state) => state.transactions);
  const financeIsSyncing = useFinanceStore((state) => state.isSyncing);
  const financeSyncError = useFinanceStore((state) => state.syncError);
  const financeLastSyncedAt = useFinanceStore((state) => state.lastSyncedAt);
  const goals = useGoalStore((state) => state.goals);
  const goalsIsSyncing = useGoalStore((state) => state.isSyncing);
  const goalsSyncError = useGoalStore((state) => state.syncError);
  const goalsLastSyncedAt = useGoalStore((state) => state.lastSyncedAt);
  const habits = useHabitStore((state) => state.habits);
  const habitsIsSyncing = useHabitStore((state) => state.isSyncing);
  const habitsSyncError = useHabitStore((state) => state.syncError);
  const habitsLastSyncedAt = useHabitStore((state) => state.lastSyncedAt);
  const journals = useJournalStore((state) => state.journals);
  const journalsIsSyncing = useJournalStore((state) => state.isSyncing);
  const journalsSyncError = useJournalStore((state) => state.syncError);
  const journalsLastSyncedAt = useJournalStore((state) => state.lastSyncedAt);
  const profile = useAuthStore((state) => state.profile);
  const budgets = useBudgetStore((state) => state.budgets);
  const budgetsIsSyncing = useBudgetStore((state) => state.isSyncing);
  const budgetsSyncError = useBudgetStore((state) => state.syncError);
  const budgetsLastSyncedAt = useBudgetStore((state) => state.lastSyncedAt);

  const activeTasks = useMemo(() => sortActiveTasks(tasks), [tasks]);
  const todayActiveTasks = useMemo(() => tasks.filter((task) => isDueTodayOrOverdue(task)), [tasks]);
  const completedTodayCount = useMemo(
    () =>
      tasks.filter(
        (task) => task.completedAt && isSameDate(new Date(task.completedAt), new Date())
      ).length,
    [tasks]
  );
  const priorityTasks = useMemo(() => activeTasks.slice(0, 3), [activeTasks]);

  const sortedTransactions = useMemo(() => sortTransactions(transactions), [transactions]);
  const totalIncome = useMemo(() => getTotalIncome(transactions), [transactions]);
  const totalExpense = useMemo(() => getTotalExpense(transactions), [transactions]);
  const balance = totalIncome - totalExpense;
  const latestTransaction = sortedTransactions[0];
  const currentBudgetPeriod = useMemo(() => getCurrentBudgetPeriod(), []);
  const budgetSummary = useMemo(
    () =>
      getBudgetSummary(
        budgets,
        currentBudgetPeriod.month,
        currentBudgetPeriod.year,
        transactions
      ),
    [budgets, currentBudgetPeriod.month, currentBudgetPeriod.year, transactions]
  );

  const activeGoals = useMemo(
    () => sortGoals(goals.filter((goal) => goal.status === 'active')),
    [goals]
  );
  const previewGoals = useMemo(() => activeGoals.slice(0, 3), [activeGoals]);
  const overallGoalProgress = useMemo(() => getOverallGoalProgress(goals), [goals]);

  const todayCompletedHabits = useMemo(() => getTodayCompletedCount(habits), [habits]);
  const habitProgress = useMemo(() => getTodayProgress(habits), [habits]);
  const previewHabits = useMemo(() => habits.slice(0, 3), [habits]);

  const todayJournal = useMemo(() => getTodayJournal(journals), [journals]);
  const briefing = useMemo(
    () =>
      buildBriefing({
        activeTasks: todayActiveTasks,
        habitProgress,
        totalExpense,
        totalIncome,
      }),
    [habitProgress, todayActiveTasks, totalExpense, totalIncome]
  );
  const visualSummary = useMemo(
    () =>
      buildDashboardVisualSummary({
        budgets,
        goals,
        habits,
        journals,
        tasks,
        transactions,
      }),
    [budgets, goals, habits, journals, tasks, transactions]
  );

  const moodValue = todayJournal
    ? `${todayJournal.moodEmoji} ${getMoodLabel(todayJournal.mood)}`
    : 'Belum ada';
  const greetingName = profile?.full_name?.trim() || 'orang sukses';
  const isSyncing =
    tasksIsSyncing ||
    financeIsSyncing ||
    goalsIsSyncing ||
    habitsIsSyncing ||
    journalsIsSyncing ||
    budgetsIsSyncing;
  const syncError =
    tasksSyncError ??
    financeSyncError ??
    goalsSyncError ??
    habitsSyncError ??
    journalsSyncError ??
    budgetsSyncError;
  const lastSyncedAt = useMemo(
    () =>
      getLatestSyncTime([
        tasksLastSyncedAt,
        financeLastSyncedAt,
        goalsLastSyncedAt,
        habitsLastSyncedAt,
        journalsLastSyncedAt,
        budgetsLastSyncedAt,
      ]),
    [
      budgetsLastSyncedAt,
      financeLastSyncedAt,
      goalsLastSyncedAt,
      habitsLastSyncedAt,
      journalsLastSyncedAt,
      tasksLastSyncedAt,
    ]
  );

  return (
    <>
    <Screen contentBottomPadding={96}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={[styles.greetingLabel, { color: colors.textSecondary }]}>{formatToday()}</Text>
          <Text style={[styles.greetingTitle, { color: colors.textPrimary }]}>
            Halo, {greetingName}
          </Text>
        </View>
        <ThemeToggle />
      </View>

      <SyncStatusPill error={syncError} isSyncing={isSyncing} lastSyncedAt={lastSyncedAt} />

      <View style={styles.summaryGrid}>
        <SummaryCard
          accent="primary"
          detail={`${completedTodayCount} selesai hari ini`}
          icon="checklist"
          title="Tugas aktif hari ini"
          value={String(todayActiveTasks.length)}
        />
        <SummaryCard
          accent="success"
          detail={`${habitProgress}% progress`}
          icon="local-fire-department"
          title="Habit selesai"
          value={`${todayCompletedHabits}/${habits.length}`}
        />
        <SummaryCard
          accent="warning"
          detail={`${transactions.length} transaksi`}
          icon="account-balance-wallet"
          title="Saldo saat ini"
          value={formatCompactCurrency(balance)}
        />
        <SummaryCard
          accent="danger"
          detail={todayJournal ? todayJournal.title : 'Tulis jurnal hari ini'}
          icon="sentiment-satisfied"
          title="Mood hari ini"
          value={moodValue}
        />
      </View>

      <DailyBriefingCard title="Daily briefing" description={briefing} />

      <View style={styles.section}>
        <SectionHeader
          actionLabel="Kelola"
          onActionPress={() => router.push('/(tabs)/budget' as never)}
          title="Budget Bulan Ini"
        />
        {budgetSummary.items.length > 0 ? (
          <ProgressCard
            accent={budgetSummary.overBudgetCount > 0 ? 'danger' : 'primary'}
            description={`${formatCurrency(budgetSummary.totalUsed)} terpakai dari ${formatCurrency(
              budgetSummary.totalBudget
            )}`}
            icon="account-balance-wallet"
            progress={
              budgetSummary.totalBudget > 0
                ? Math.min((budgetSummary.totalUsed / budgetSummary.totalBudget) * 100, 100)
                : 0
            }
            title="Kontrol pengeluaran"
            value={
              budgetSummary.overBudgetCount > 0
                ? `${budgetSummary.overBudgetCount} over`
                : formatCompactCurrency(budgetSummary.remainingBudget)
            }
          />
        ) : (
          <EmptyState
            compact
            description="Buat budget bulanan untuk membatasi pengeluaran per kategori."
            icon="account-balance-wallet"
            title="Budget belum dibuat"
          />
        )}
      </View>

      <DashboardVisualSection summary={visualSummary} />

      <View style={styles.section}>
        <SectionHeader
          actionLabel="Lihat semua"
          onActionPress={() => router.push('/(tabs)/goals' as never)}
          title="Target tabungan"
        />
        <View style={styles.stack}>
          <ProgressCard
            accent={overallGoalProgress >= 100 ? 'success' : 'primary'}
            description={`${activeGoals.length} target tabungan aktif sedang berjalan.`}
            icon="savings"
            progress={overallGoalProgress}
            title="Progress semua target"
            value={`${overallGoalProgress}%`}
          />
          {previewGoals.length > 0 ? (
            previewGoals.map((goal) => (
              <InfoRow
                accentColor={goal.status === 'completed' ? colors.success : colors.primary}
                detail={`${goal.category} - ${formatGoalDeadline(goal.deadline)} - ${formatGoalValue(
                  goal.currentValue,
                  'money'
                )}/${formatGoalValue(goal.targetValue, 'money')}`}
                icon="savings"
                key={goal.id}
                title={goal.title}
                value={`${getGoalProgress(goal)}%`}
              />
            ))
          ) : (
            <EmptyState
              compact
              description="Belum ada target tabungan aktif untuk dilacak dari dashboard."
              icon="savings"
              title="Target tabungan kosong"
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader
          actionLabel="Lihat semua"
          onActionPress={() => router.push('/(tabs)/tasks' as never)}
          title="Tugas prioritas"
        />
        <View style={styles.stack}>
          {priorityTasks.length > 0 ? (
            priorityTasks.map((task) => (
              <TaskPreviewCard
                key={task.id}
                priority={task.priority}
                tag={task.category}
                time={getPriorityTaskTime(task)}
                title={task.title}
              />
            ))
          ) : (
            <EmptyState
              compact
              description="Tidak ada tugas aktif yang perlu dikejar."
              icon="task-alt"
              title="Tugas kosong"
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Habit progress" />
        <View style={styles.stack}>
          <ProgressCard
            accent="success"
            description={`${todayCompletedHabits} dari ${habits.length} habit sudah selesai hari ini.`}
            icon="trending-up"
            progress={habitProgress}
            title="Progress hari ini"
            value={`${habitProgress}%`}
          />
          {previewHabits.length > 0 ? (
            previewHabits.map((habit) => {
              const completed = isHabitCompletedToday(habit);

              return (
                <InfoRow
                  accentColor={completed ? colors.success : colors.warning}
                  detail={getHabitDetail(habit)}
                  icon={completed ? 'check-circle' : 'radio-button-unchecked'}
                  key={habit.id}
                  title={`${habit.icon} ${habit.name}`}
                  value={completed ? 'Selesai' : 'Belum'}
                />
              );
            })
          ) : (
            <EmptyState
              compact
              description="Belum ada habit untuk dilacak hari ini."
              icon="track-changes"
              title="Habit kosong"
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Finance summary" />
        <View style={styles.stack}>
          <ProgressCard
            accent={balance >= 0 ? 'primary' : 'danger'}
            description={`Pemasukan ${formatCurrency(totalIncome)} • Pengeluaran ${formatCurrency(
              totalExpense
            )}`}
            icon="payments"
            progress={totalIncome > 0 ? Math.max(0, Math.min((balance / totalIncome) * 100, 100)) : 0}
            title="Saldo bersih"
            value={formatCurrency(balance)}
          />
          {latestTransaction ? (
            <InfoRow
              accentColor={getTransactionAccent(colors, latestTransaction)}
              detail={`${latestTransaction.category} • ${formatTransactionDate(latestTransaction.date)}`}
              icon={latestTransaction.type === 'income' ? 'south-west' : 'north-east'}
              title={latestTransaction.title}
              value={`${latestTransaction.type === 'income' ? '+' : '-'}${formatCompactCurrency(
                latestTransaction.amount
              )}`}
            />
          ) : (
            <EmptyState
              compact
              description="Catat transaksi pertama untuk melihat ringkasan."
              icon="account-balance-wallet"
              title="Transaksi kosong"
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Journal & mood" />
        {todayJournal ? (
          <JournalCard
            date={formatJournalDate(todayJournal.date, { withYear: true })}
            mood={todayJournal.moodEmoji}
            summary={todayJournal.content}
            tags={todayJournal.tags}
            title={todayJournal.title}
          />
        ) : (
          <EmptyState
            compact
            description="Mood dan catatan hari ini akan muncul di dashboard setelah kamu menulis jurnal."
            icon="edit-note"
            title="Belum ada jurnal hari ini"
          />
        )}
      </View>
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  greeting: {
    flex: 1,
    gap: 4,
  },
  greetingLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  greetingTitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 32,
  },
  section: {
    gap: 12,
  },
  stack: {
    gap: 10,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  syncPill: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  syncIconWrap: {
    alignItems: 'center',
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  syncTextWrap: {
    flex: 1,
    gap: 2,
  },
  syncLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  syncDetail: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0,
  },
  infoRow: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  infoIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  infoContent: {
    flex: 1,
    gap: 4,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 18,
  },
  infoDetail: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 17,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
