import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { StreakBadge } from './streak-badge';
import { WeeklyProgressDots } from './weekly-progress-dots';

type HabitCardProps = {
  name: string;
  description?: string;
  icon: string;
  category: string;
  streak: number;
  weeklyCompleted: number;
  weeklyGoal: number;
  week: boolean[];
  completedToday: boolean;
  reminderEnabled?: boolean;
  reminderTime?: string;
  onComplete: () => void;
  onDelete: () => void;
  onEdit: () => void;
};

export function HabitCard({
  name,
  description,
  icon,
  category,
  streak,
  weeklyCompleted,
  weeklyGoal,
  week,
  completedToday,
  reminderEnabled = false,
  reminderTime = '19:00',
  onComplete,
  onDelete,
  onEdit,
}: HabitCardProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onEdit}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: completedToday ? 0.78 : 1,
        },
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
          <Text style={styles.emoji}>{icon}</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{name}</Text>
          {description ? (
            <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completedToday, disabled: completedToday }}
          disabled={completedToday}
          onPress={(event) => {
            event.stopPropagation();
            onComplete();
          }}
          style={[
            styles.checkButton,
            {
              backgroundColor: completedToday ? colors.success : colors.cardSecondary,
              borderColor: completedToday ? colors.success : colors.border,
            },
          ]}>
          {completedToday ? <MaterialIcons name="check" size={18} color="#FFFFFF" /> : null}
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        <Text
          style={[
            styles.category,
            { backgroundColor: colors.cardSecondary, color: colors.textSecondary },
          ]}>
          {category}
        </Text>
        <StreakBadge value={`🔥 ${streak} hari`} />
        {reminderEnabled ? (
          <Text
            style={[
              styles.reminderBadge,
              { backgroundColor: colors.cardSecondary, color: colors.primary },
            ]}>
            Reminder {reminderTime}
          </Text>
        ) : null}
        {completedToday ? (
          <Text style={[styles.doneLabel, { color: colors.success }]}>Selesai hari ini</Text>
        ) : null}
      </View>

      <View style={styles.progressHeader}>
        <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>Progress mingguan</Text>
        <Text style={[styles.progressValue, { color: colors.textSecondary }]}>
          {weeklyCompleted}/{weeklyGoal}
        </Text>
      </View>
      <WeeklyProgressDots days={week} />

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Edit habit"
          accessibilityRole="button"
          onPress={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="edit" size={16} color={colors.textSecondary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Hapus habit"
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
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 16,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  emoji: {
    fontSize: 22,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 21,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
  checkButton: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  category: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  doneLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  reminderBadge: {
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
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
});
