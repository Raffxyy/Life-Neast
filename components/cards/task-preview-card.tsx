import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/store/themeStore';

type Priority = 'high' | 'medium' | 'low';

type TaskPreviewCardProps = {
  title: string;
  time: string;
  priority: Priority;
  tag: string;
};

const priorityLabel = {
  high: 'Tinggi',
  medium: 'Sedang',
  low: 'Rendah',
};

function getPriorityColor(colors: ThemeColors, priority: Priority) {
  if (priority === 'high') {
    return colors.danger;
  }

  if (priority === 'medium') {
    return colors.warning;
  }

  return colors.success;
}

export function TaskPreviewCard({ title, time, priority, tag }: TaskPreviewCardProps) {
  const { colors } = useAppTheme();
  const priorityColor = getPriorityColor(colors, priority);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statusDot, { borderColor: priorityColor }]} />
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <View style={styles.metaRow}>
          <MaterialIcons name="schedule" size={13} color={colors.textSecondary} />
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{time}</Text>
          <Text style={[styles.badge, { color: priorityColor, backgroundColor: colors.cardSecondary }]}>
            {priorityLabel[priority]}
          </Text>
          <Text style={[styles.tag, { color: colors.textSecondary }]}>{tag}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  statusDot: {
    borderRadius: 999,
    borderWidth: 2,
    height: 18,
    width: 18,
  },
  content: {
    flex: 1,
    gap: 7,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
  },
  badge: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tag: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
  },
});
