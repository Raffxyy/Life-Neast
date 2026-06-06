import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HabitCard } from '@/components/habits/habit-card';
import { HabitFormModal } from '@/components/habits/habit-form-modal';
import { HabitSummaryCard } from '@/components/habits/habit-summary-card';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { useHabitStore } from '@/store/habitStore';
import { useAppTheme } from '@/store/themeStore';
import { Habit, NewHabitInput } from '@/types/habit';
import { confirmDelete } from '@/utils/alerts';
import {
  getBestStreak,
  getHabitWeeklyProgress,
  getTodayCompletedCount,
  getTodayProgress,
  isHabitCompletedToday,
} from '@/utils/habit';

export default function HabitsScreen() {
  const { colors } = useAppTheme();
  const habits = useHabitStore((state) => state.habits);
  const addHabit = useHabitStore((state) => state.addHabit);
  const updateHabit = useHabitStore((state) => state.updateHabit);
  const deleteHabit = useHabitStore((state) => state.deleteHabit);
  const completeHabitToday = useHabitStore((state) => state.completeHabitToday);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const completedToday = useMemo(() => getTodayCompletedCount(habits), [habits]);
  const progressToday = useMemo(() => getTodayProgress(habits), [habits]);
  const bestStreak = useMemo(() => getBestStreak(habits), [habits]);
  const summaries = [
    {
      title: 'Habit aktif',
      value: String(habits.length),
      detail: 'rutinitas',
      icon: 'track-changes' as const,
      accent: 'primary' as const,
    },
    {
      title: 'Selesai hari ini',
      value: String(completedToday),
      detail: `${Math.max(habits.length - completedToday, 0)} tersisa`,
      icon: 'task-alt' as const,
      accent: 'success' as const,
    },
    {
      title: 'Streak terbaik',
      value: `${bestStreak} hari`,
      detail: 'rekor aktif',
      icon: 'local-fire-department' as const,
      accent: 'warning' as const,
    },
    {
      title: 'Progress',
      value: `${progressToday}%`,
      detail: 'hari ini',
      icon: 'donut-large' as const,
      accent: 'danger' as const,
    },
  ];

  function handleAddHabit() {
    setIsAddModalVisible(true);
  }

  function handleSubmitHabit(habit: NewHabitInput) {
    addHabit(habit);
    setIsAddModalVisible(false);
  }

  function handleUpdateHabit(habit: NewHabitInput) {
    if (!editingHabit) {
      return;
    }

    updateHabit(editingHabit.id, habit);
    setEditingHabit(null);
  }

  function handleDeleteHabit(habit: Habit) {
    confirmDelete({
      title: 'Hapus habit?',
      message: 'Habit ini akan dihapus dari daftar.',
      onConfirm: () => deleteHabit(habit.id),
    });
  }

  return (
    <Screen
      contentBottomPadding={128}
      floatingAction={<FloatingAddButton accessibilityLabel="Tambah habit" onPress={handleAddHabit} />}>
      <View style={styles.screenBody}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Habit Tracker</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Bangun kebiasaan kecil setiap hari
          </Text>
        </View>

        <View style={styles.summaryGrid}>
          {summaries.map((summary) => (
            <HabitSummaryCard key={summary.title} {...summary} />
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader title="Habit hari ini" />
          <View style={styles.habitList}>
            {habits.length > 0 ? (
              habits.map((habit) => {
                const weeklyProgress = getHabitWeeklyProgress(habit);

                return (
                  <HabitCard
                    category={habit.category}
                    completedToday={isHabitCompletedToday(habit)}
                    description={habit.description}
                    icon={habit.icon}
                    key={habit.id}
                    name={habit.name}
                    onComplete={() => completeHabitToday(habit.id)}
                    onDelete={() => handleDeleteHabit(habit)}
                    onEdit={() => setEditingHabit(habit)}
                    reminderEnabled={habit.reminderEnabled}
                    reminderTime={habit.reminderTime}
                    streak={habit.streak}
                    week={weeklyProgress.days}
                    weeklyCompleted={weeklyProgress.completed}
                    weeklyGoal={weeklyProgress.goal}
                  />
                );
              })
            ) : (
              <EmptyState
                description="Tambahkan kebiasaan pertama kamu hari ini"
                icon="track-changes"
                title="Belum ada habit"
              />
            )}
          </View>
        </View>
      </View>
      <HabitFormModal
        onClose={() => setIsAddModalVisible(false)}
        onSubmit={handleSubmitHabit}
        visible={isAddModalVisible}
      />
      <HabitFormModal
        editingHabit={editingHabit}
        onClose={() => setEditingHabit(null)}
        onSubmit={handleUpdateHabit}
        visible={Boolean(editingHabit)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenBody: {
    flex: 1,
    gap: 20,
    minHeight: 640,
  },
  header: {
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 20,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  section: {
    gap: 12,
  },
  habitList: {
    gap: 14,
  },
});
