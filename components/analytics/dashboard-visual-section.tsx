import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/store/themeStore';
import { DashboardVisualSummary } from '@/utils/dashboardVisualSummary';
import { formatCompactCurrency, formatCurrency } from '@/utils/finance';

type DashboardVisualSectionProps = {
  summary: DashboardVisualSummary;
};

type Accent = 'primary' | 'success' | 'warning' | 'danger';

const moodLabels: Record<string, string> = {
  bad: 'Buruk',
  normal: 'Biasa',
  good: 'Baik',
  happy: 'Senang',
  excited: 'Semangat',
};

export function DashboardVisualSection({ summary }: DashboardVisualSectionProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Visual Mingguan</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          7 hari terakhir dari data yang sudah tersinkron
        </Text>
      </View>

      <CashflowChartCard summary={summary} />
      <BudgetInsightCard summary={summary} />
      <TaskAndHabitRow summary={summary} />
      <GoalProgressMiniCard summary={summary} />
      <MoodMiniSummary summary={summary} />
    </View>
  );
}

function StatChartCard({
  accent = 'primary',
  children,
  icon,
  subtitle,
  title,
}: {
  accent?: Accent;
  children: ReactNode;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  subtitle: string;
  title: string;
}) {
  const { colors } = useAppTheme();
  const accentColor = getAccentColor(colors, accent);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.cardIcon, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name={icon} size={19} color={accentColor} />
        </View>
        <View style={styles.cardHeaderText}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

function CashflowChartCard({ summary }: DashboardVisualSectionProps) {
  const { colors } = useAppTheme();
  const hasData = summary.cashflow.days.some((day) => day.income > 0 || day.expense > 0);

  return (
    <StatChartCard
      accent={summary.cashflow.netCashflow >= 0 ? 'success' : 'danger'}
      icon="bar-chart"
      subtitle={`Net ${formatCurrency(summary.cashflow.netCashflow)}`}
      title="Cashflow 7 Hari">
      {hasData ? (
        <>
          <MiniBarChart
            days={summary.cashflow.days.map((day) => ({
              key: day.key,
              label: day.label,
              positive: day.income,
              negative: day.expense,
            }))}
          />
          <View style={styles.metricRow}>
            <MetricPill color={colors.success} label="Masuk" value={formatCompactCurrency(summary.cashflow.totalIncome)} />
            <MetricPill color={colors.danger} label="Keluar" value={formatCompactCurrency(summary.cashflow.totalExpense)} />
            <MetricPill
              color={summary.cashflow.netCashflow >= 0 ? colors.success : colors.danger}
              label="Net"
              value={formatCompactCurrency(summary.cashflow.netCashflow)}
            />
          </View>
        </>
      ) : (
        <SmallEmptyState icon="account-balance-wallet" text="Belum ada transaksi 7 hari terakhir." />
      )}
    </StatChartCard>
  );
}

function BudgetInsightCard({ summary }: DashboardVisualSectionProps) {
  const { colors } = useAppTheme();
  const hasBudget = summary.budgets.categoryCount > 0;
  const usedPercent =
    summary.budgets.totalBudget > 0
      ? Math.min(Math.round((summary.budgets.totalUsed / summary.budgets.totalBudget) * 100), 100)
      : 0;

  return (
    <StatChartCard
      accent={summary.budgets.overBudgetCount > 0 ? 'danger' : usedPercent >= 80 ? 'warning' : 'primary'}
      icon="account-balance-wallet"
      subtitle={`${summary.budgets.categoryCount} kategori budget bulan ini`}
      title="Budget Insight">
      {hasBudget ? (
        <View style={styles.budgetInsight}>
          <ProgressBar value={usedPercent} />
          <View style={styles.metricRow}>
            <MetricPill color={colors.primary} label="Budget" value={formatCompactCurrency(summary.budgets.totalBudget)} />
            <MetricPill color={colors.danger} label="Terpakai" value={formatCompactCurrency(summary.budgets.totalUsed)} />
            <MetricPill
              color={summary.budgets.remainingBudget >= 0 ? colors.success : colors.danger}
              label="Sisa"
              value={formatCompactCurrency(summary.budgets.remainingBudget)}
            />
          </View>
          <Text style={[styles.budgetInsightText, { color: colors.textSecondary }]}>
            {summary.budgets.overBudgetCount > 0
              ? `${summary.budgets.overBudgetCount} kategori sudah lewat budget.`
              : summary.budgets.warningBudgetCount > 0
                ? `${summary.budgets.warningBudgetCount} kategori hampir habis.`
                : 'Budget bulan ini masih aman.'}
          </Text>
        </View>
      ) : (
        <SmallEmptyState icon="account-balance-wallet" text="Belum ada budget bulan ini." />
      )}
    </StatChartCard>
  );
}

function TaskAndHabitRow({ summary }: DashboardVisualSectionProps) {
  return (
    <View style={styles.twoColumn}>
      <StatChartCard
        accent={summary.tasks.completionRate >= 70 ? 'success' : 'warning'}
        icon="task-alt"
        subtitle={`${summary.tasks.completedThisWeek}/${summary.tasks.totalThisWeek} selesai minggu ini`}
        title="Task Completion">
        <ProgressBar value={summary.tasks.completionRate} />
        <View style={styles.compactStats}>
          <TextLine label="Completion" value={`${summary.tasks.completionRate}%`} />
          <TextLine label="Aktif" value={String(summary.tasks.activeCount)} />
        </View>
      </StatChartCard>

      <StatChartCard
        accent="success"
        icon="local-fire-department"
        subtitle={`${summary.habits.totalCompletions} checklist 7 hari`}
        title="Habit Mingguan">
        <HabitDots days={summary.habits.days} />
        <View style={styles.compactStats}>
          <TextLine label="Hari ini" value={`${summary.habits.todayProgress}%`} />
        </View>
      </StatChartCard>
    </View>
  );
}

function GoalProgressMiniCard({ summary }: DashboardVisualSectionProps) {
  const { colors } = useAppTheme();

  return (
    <StatChartCard
      accent="primary"
      icon="savings"
      subtitle={`${summary.goals.activeGoals.length} target aktif ditampilkan`}
      title="Goal Tabungan">
      {summary.goals.activeGoals.length > 0 ? (
        <View style={styles.goalList}>
          {summary.goals.activeGoals.map((goal) => (
            <View key={goal.id} style={styles.goalItem}>
              <View style={styles.goalHeader}>
                <Text numberOfLines={1} style={[styles.goalTitle, { color: colors.textPrimary }]}>
                  {goal.title}
                </Text>
                <Text style={[styles.goalPercent, { color: colors.primary }]}>
                  {goal.progressPercent}%
                </Text>
              </View>
              <ProgressBar value={goal.progressPercent} />
              <Text style={[styles.goalValue, { color: colors.textSecondary }]}>
                {formatCurrency(goal.currentValue)} / {formatCurrency(goal.targetValue)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <SmallEmptyState icon="savings" text="Belum ada goal tabungan aktif." />
      )}
    </StatChartCard>
  );
}

function MoodMiniSummary({ summary }: DashboardVisualSectionProps) {
  const { colors } = useAppTheme();
  const moodEntries = Object.entries(summary.journals.moodSummary);

  return (
    <StatChartCard
      accent="warning"
      icon="sentiment-satisfied"
      subtitle={`${summary.journals.journalCount} jurnal 7 hari terakhir`}
      title="Mood & Journal">
      {summary.journals.journalCount > 0 ? (
        <View style={styles.moodContent}>
          <View style={[styles.latestMood, { backgroundColor: colors.cardSecondary }]}>
            <Text style={[styles.latestMoodLabel, { color: colors.textSecondary }]}>Mood terakhir</Text>
            <Text style={[styles.latestMoodValue, { color: colors.textPrimary }]}>
              {summary.journals.latestMood ?? 'Belum ada'}
            </Text>
            {summary.journals.latestTitle ? (
              <Text numberOfLines={1} style={[styles.latestMoodLabel, { color: colors.textSecondary }]}>
                {summary.journals.latestTitle}
              </Text>
            ) : null}
          </View>
          <View style={styles.moodChips}>
            {moodEntries.map(([mood, count]) => (
              <View
                key={mood}
                style={[styles.moodChip, { backgroundColor: colors.cardSecondary, borderColor: colors.border }]}>
                <Text style={[styles.moodChipText, { color: colors.textPrimary }]}>
                  {moodLabels[mood] ?? mood}: {count}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <SmallEmptyState icon="edit-note" text="Belum ada jurnal 7 hari terakhir." />
      )}
    </StatChartCard>
  );
}

function MiniBarChart({
  days,
}: {
  days: { key: string; label: string; positive: number; negative: number }[];
}) {
  const { colors } = useAppTheme();
  const maxValue = Math.max(
    1,
    ...days.flatMap((day) => [day.positive, day.negative])
  );

  return (
    <View style={styles.chartRow}>
      {days.map((day) => (
        <View key={day.key} style={styles.chartDay}>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.positiveBar,
                {
                  backgroundColor: colors.success,
                  height: `${Math.max(6, (day.positive / maxValue) * 54)}%`,
                  opacity: day.positive > 0 ? 1 : 0.22,
                },
              ]}
            />
            <View
              style={[
                styles.negativeBar,
                {
                  backgroundColor: colors.danger,
                  height: `${Math.max(6, (day.negative / maxValue) * 54)}%`,
                  opacity: day.negative > 0 ? 1 : 0.22,
                },
              ]}
            />
          </View>
          <Text style={[styles.chartLabel, { color: colors.textSecondary }]}>{day.label}</Text>
        </View>
      ))}
    </View>
  );
}

function HabitDots({ days }: { days: { key: string; label: string; completed: number }[] }) {
  const { colors } = useAppTheme();
  const maxValue = Math.max(1, ...days.map((day) => day.completed));

  return (
    <View style={styles.habitDots}>
      {days.map((day) => (
        <View key={day.key} style={styles.habitDotItem}>
          <View
            style={[
              styles.habitDot,
              {
                backgroundColor: day.completed > 0 ? colors.success : colors.cardSecondary,
                borderColor: colors.border,
                transform: [{ scale: day.completed > 0 ? 0.86 + (day.completed / maxValue) * 0.28 : 0.86 }],
              },
            ]}
          />
          <Text style={[styles.chartLabel, { color: colors.textSecondary }]}>{day.label}</Text>
        </View>
      ))}
    </View>
  );
}

function ProgressBar({ value }: { value: number }) {
  const { colors } = useAppTheme();
  const normalizedValue = Math.max(0, Math.min(value, 100));

  return (
    <View style={[styles.progressTrack, { backgroundColor: colors.cardSecondary }]}>
      <View
        style={[
          styles.progressFill,
          {
            backgroundColor: normalizedValue >= 100 ? colors.success : colors.primary,
            width: `${normalizedValue}%`,
          },
        ]}
      />
    </View>
  );
}

function MetricPill({ color, label, value }: { color: string; label: string; value: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.metricPill, { backgroundColor: colors.cardSecondary }]}>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

function TextLine({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.textLine}>
      <Text style={[styles.textLineLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.textLineValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

function SmallEmptyState({ icon, text }: { icon: ComponentProps<typeof MaterialIcons>['name']; text: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.smallEmpty, { backgroundColor: colors.cardSecondary }]}>
      <MaterialIcons name={icon} size={18} color={colors.textSecondary} />
      <Text style={[styles.smallEmptyText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

function getAccentColor(colors: ThemeColors, accent: Accent) {
  return colors[accent];
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    gap: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 18,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
    padding: 14,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  cardIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  cardHeaderText: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 17,
  },
  chartRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
    minHeight: 94,
  },
  chartDay: {
    alignItems: 'center',
    flex: 1,
    gap: 7,
  },
  barTrack: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
    height: 70,
    justifyContent: 'center',
    width: '100%',
  },
  positiveBar: {
    alignSelf: 'flex-end',
    borderRadius: 999,
    minHeight: 4,
    width: 7,
  },
  negativeBar: {
    alignSelf: 'flex-end',
    borderRadius: 999,
    minHeight: 4,
    width: 7,
  },
  chartLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  budgetInsight: {
    gap: 12,
  },
  budgetInsightText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 17,
  },
  metricPill: {
    borderRadius: 12,
    flex: 1,
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  twoColumn: {
    gap: 10,
  },
  compactStats: {
    gap: 7,
  },
  textLine: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  textLineLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  textLineValue: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
  },
  progressTrack: {
    borderRadius: 999,
    height: 9,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
    minWidth: 4,
  },
  habitDots: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 54,
  },
  habitDotItem: {
    alignItems: 'center',
    gap: 8,
  },
  habitDot: {
    borderRadius: 999,
    borderWidth: 1,
    height: 18,
    width: 18,
  },
  goalList: {
    gap: 12,
  },
  goalItem: {
    gap: 7,
  },
  goalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  goalTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
  },
  goalPercent: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  goalValue: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  moodContent: {
    gap: 10,
  },
  latestMood: {
    borderRadius: 14,
    gap: 4,
    padding: 12,
  },
  latestMoodLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
  },
  latestMoodValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
  },
  moodChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moodChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  moodChipText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  smallEmpty: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  smallEmptyText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 17,
  },
});
