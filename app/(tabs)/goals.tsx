import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ProgressCard } from '@/components/cards/progress-card';
import { GoalCard } from '@/components/goals/goal-card';
import { GoalFormModal } from '@/components/goals/goal-form-modal';
import { GoalProgressModal } from '@/components/goals/goal-progress-modal';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { useGoalStore } from '@/store/goalStore';
import { useAppTheme } from '@/store/themeStore';
import { Goal, NewGoalInput } from '@/types/goal';
import { confirmDelete } from '@/utils/alerts';
import { formatGoalValue, getGoalProgress, sortGoals } from '@/utils/goal';

function getOverallProgress(goals: Goal[]) {
  if (goals.length === 0) {
    return 0;
  }

  const totalProgress = goals.reduce((total, goal) => total + getGoalProgress(goal), 0);
  return Math.round(totalProgress / goals.length);
}

export default function GoalsScreen() {
  const { colors } = useAppTheme();
  const goals = useGoalStore((state) => state.goals);
  const addGoal = useGoalStore((state) => state.addGoal);
  const updateGoal = useGoalStore((state) => state.updateGoal);
  const updateGoalProgress = useGoalStore((state) => state.updateGoalProgress);
  const deleteGoal = useGoalStore((state) => state.deleteGoal);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [updatingGoal, setUpdatingGoal] = useState<Goal | null>(null);

  const sortedGoals = useMemo(() => sortGoals(goals), [goals]);
  const activeGoals = useMemo(() => goals.filter((goal) => goal.status === 'active'), [goals]);
  const completedGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'completed'),
    [goals]
  );
  const archivedGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'archived'),
    [goals]
  );
  const overallProgress = useMemo(() => getOverallProgress(goals), [goals]);
  const nearestGoal = activeGoals.length > 0 ? sortGoals(activeGoals)[0] : null;

  function handleSubmitGoal(goal: NewGoalInput) {
    addGoal(goal);
    setIsAddModalVisible(false);
  }

  function handleUpdateGoal(goal: NewGoalInput) {
    if (!editingGoal) {
      return;
    }

    updateGoal(editingGoal.id, goal);
    setEditingGoal(null);
  }

  function handleAddMoney(amount: number) {
    if (!updatingGoal) {
      return;
    }

    const nextValue = Math.min(updatingGoal.currentValue + amount, updatingGoal.targetValue);
    updateGoalProgress(updatingGoal.id, nextValue);
    setUpdatingGoal(null);
  }

  function handleDeleteGoal(goal: Goal) {
    confirmDelete({
      title: 'Hapus goal?',
      message: 'Goal ini akan dihapus dari daftar.',
      onConfirm: () => deleteGoal(goal.id),
    });
  }

  return (
    <Screen
      contentBottomPadding={128}
      floatingAction={
        <FloatingAddButton accessibilityLabel="Tambah goal" onPress={() => setIsAddModalVisible(true)} />
      }>
      <View style={styles.screenBody}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Goals Tracker</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Pantau target tabungan dan uang yang sudah terkumpul.
          </Text>
        </View>

        <ProgressCard
          accent={overallProgress >= 100 ? 'success' : 'primary'}
          description={
            nearestGoal
              ? `Target terdekat: ${nearestGoal.title} - ${formatGoalValue(
                  nearestGoal.currentValue,
                  'money'
                )}/${formatGoalValue(nearestGoal.targetValue, 'money')}`
              : 'Tambahkan target tabungan pertama untuk mulai melacak progress.'
          }
          icon="savings"
          progress={overallProgress}
          title="Progress semua target"
          value={`${overallProgress}%`}
        />

        <View style={styles.summaryGrid}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
              {activeGoals.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Aktif</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryValue, { color: colors.success }]}>
              {completedGoals.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Selesai</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryValue, { color: colors.textSecondary }]}>
              {archivedGoals.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Arsip</Text>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Target tabungan" />
          <View style={styles.goalList}>
            {sortedGoals.length > 0 ? (
              sortedGoals.map((goal) => (
                <GoalCard
                  goal={goal}
                  key={goal.id}
                  onAddMoney={() => setUpdatingGoal(goal)}
                  onDelete={() => handleDeleteGoal(goal)}
                  onEdit={() => setEditingGoal(goal)}
                />
              ))
            ) : (
              <EmptyState
                description="Buat target tabungan pertama dan pantau progress-nya dari sini."
                icon="savings"
                title="Belum ada target tabungan"
              />
            )}
          </View>
        </View>
      </View>

      <GoalFormModal
        onClose={() => setIsAddModalVisible(false)}
        onSubmit={handleSubmitGoal}
        visible={isAddModalVisible}
      />
      <GoalFormModal
        editingGoal={editingGoal}
        onClose={() => setEditingGoal(null)}
        onSubmit={handleUpdateGoal}
        visible={Boolean(editingGoal)}
      />
      <GoalProgressModal
        goal={updatingGoal}
        onClose={() => setUpdatingGoal(null)}
        onSubmit={handleAddMoney}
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
    gap: 10,
  },
  summaryCard: {
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    padding: 14,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 29,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  section: {
    gap: 12,
  },
  goalList: {
    gap: 12,
  },
});
