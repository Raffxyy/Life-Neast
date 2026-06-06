import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { TaskPriority } from '@/types/task';
import { PriorityBadge } from './priority-badge';

type TaskCardProps = {
  title: string;
  description?: string;
  deadlineLabel: string;
  priority: TaskPriority;
  category: string;
  completed: boolean;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
  onComplete: () => void;
  onDelete: () => void;
  onEdit: () => void;
};

export function TaskCard({
  title,
  description,
  deadlineLabel,
  priority,
  category,
  completed,
  reminderEnabled = false,
  reminderMinutesBefore = 15,
  onComplete,
  onDelete,
  onEdit,
}: TaskCardProps) {
  const { colors } = useAppTheme();
  const cardContent = (
    <>
      <Pressable
        accessibilityLabel={completed ? 'Tugas sudah selesai' : 'Tandai tugas selesai'}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed, disabled: completed }}
        disabled={completed}
        onPress={(event) => {
          event.stopPropagation();
          onComplete();
        }}
        style={[
          styles.checkbox,
          {
            backgroundColor: completed ? colors.primary : 'transparent',
            borderColor: completed ? colors.primary : colors.border,
          },
        ]}>
        {completed ? <MaterialIcons name="check" size={14} color="#FFFFFF" /> : null}
      </Pressable>

      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            {
              color: completed ? colors.textSecondary : colors.textPrimary,
              textDecorationLine: completed ? 'line-through' : 'none',
            },
          ]}>
          {title}
        </Text>
        {description ? (
          <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
        ) : null}
        <View style={styles.metaRow}>
          <View style={styles.timeWrap}>
            <MaterialIcons name="schedule" size={14} color={colors.textSecondary} />
            <Text style={[styles.time, { color: colors.textSecondary }]}>{deadlineLabel}</Text>
          </View>
          <PriorityBadge priority={priority} />
          <Text style={[styles.category, { backgroundColor: colors.cardSecondary, color: colors.textSecondary }]}>
            {category}
          </Text>
          {reminderEnabled && !completed ? (
            <Text
              style={[
                styles.reminderBadge,
                { backgroundColor: colors.cardSecondary, color: colors.primary },
              ]}>
              Reminder {reminderMinutesBefore}m
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        {!completed ? (
          <Pressable
            accessibilityLabel="Edit tugas"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onEdit();
            }}
            style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
            <MaterialIcons name="edit" size={17} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityLabel="Hapus tugas"
          accessibilityRole="button"
          onPress={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="delete-outline" size={18} color={colors.danger} />
        </Pressable>
      </View>
    </>
  );

  return (
    <Pressable
      accessibilityRole={completed ? undefined : 'button'}
      onPress={completed ? undefined : onEdit}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: completed ? 0.68 : 1,
        },
      ]}>
      {cardContent}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'flex-start',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    marginTop: 1,
    width: 22,
  },
  content: {
    flex: 1,
    gap: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 21,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
    marginTop: -4,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 10,
    rowGap: 8,
  },
  timeWrap: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  time: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  category: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  reminderBadge: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  actions: {
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 11,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
});
