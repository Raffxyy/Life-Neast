import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { Goal, GoalStatus } from '@/types/goal';
import { formatGoalDeadline, formatGoalValue, getGoalProgress } from '@/utils/goal';

type GoalCardProps = {
  goal: Goal;
  onAddMoney: () => void;
  onDelete: () => void;
  onEdit: () => void;
};

function getStatusLabel(status: GoalStatus) {
  if (status === 'completed') {
    return 'Selesai';
  }

  if (status === 'archived') {
    return 'Arsip';
  }

  return 'Aktif';
}

export function GoalCard({ goal, onAddMoney, onDelete, onEdit }: GoalCardProps) {
  const { colors } = useAppTheme();
  const progress = getGoalProgress(goal);
  const accentColor =
    goal.status === 'completed'
      ? colors.success
      : goal.status === 'archived'
        ? colors.textSecondary
        : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onEdit}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: goal.status === 'archived' ? 0.74 : 1,
        },
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="savings" size={19} color={accentColor} />
        </View>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{goal.title}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {goal.category} - {formatGoalDeadline(goal.deadline)}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: colors.cardSecondary,
              borderColor: accentColor,
            },
          ]}>
          <Text style={[styles.statusText, { color: accentColor }]}>
            {getStatusLabel(goal.status)}
          </Text>
        </View>
      </View>

      {goal.description ? (
        <Text numberOfLines={2} style={[styles.description, { color: colors.textSecondary }]}>
          {goal.description}
        </Text>
      ) : null}

      {goal.reminderEnabled && goal.status === 'active' ? (
        <Text
          style={[
            styles.reminderBadge,
            { backgroundColor: colors.cardSecondary, color: colors.primary },
          ]}>
          Reminder {goal.reminderFrequency} {goal.reminderTime}
        </Text>
      ) : null}

      <View style={styles.progressHeader}>
        <View style={styles.progressTextWrap}>
          <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
            Uang terkumpul
          </Text>
          <Text style={[styles.progressValue, { color: colors.textPrimary }]}>
            {formatGoalValue(goal.currentValue, 'money')} /{' '}
            {formatGoalValue(goal.targetValue, 'money')}
          </Text>
        </View>
        <Text style={[styles.progressPercent, { color: accentColor }]}>{progress}%</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.cardSecondary }]}>
        <View style={[styles.fill, { backgroundColor: accentColor, width: `${progress}%` }]} />
      </View>

      <View style={styles.actions}>
        {goal.status === 'active' ? (
          <Pressable
            accessibilityLabel="Tambah uang ke goal"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onAddMoney();
            }}
            style={[styles.addMoneyButton, { backgroundColor: colors.primary }]}>
            <MaterialIcons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addMoneyText}>Tambah Uang</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityLabel="Edit goal"
          accessibilityRole="button"
          onPress={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="edit" size={16} color={colors.textSecondary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Hapus goal"
          accessibilityRole="button"
          onPress={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="delete-outline" size={17} color={colors.danger} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 14,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  titleWrap: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 21,
  },
  meta: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 16,
  },
  statusBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
  reminderBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  progressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  progressTextWrap: {
    flex: 1,
    gap: 3,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
  },
  track: {
    borderRadius: 999,
    height: 8,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 999,
    height: '100%',
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  addMoneyButton: {
    alignItems: 'center',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12,
  },
  addMoneyText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
});
