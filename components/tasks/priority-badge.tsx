import { StyleSheet, Text } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/store/themeStore';
import { TaskPriority } from '@/types/task';

type PriorityBadgeProps = {
  priority: TaskPriority;
};

const labels = {
  high: 'Tinggi',
  medium: 'Sedang',
  low: 'Rendah',
};

function getPriorityColor(colors: ThemeColors, priority: TaskPriority) {
  if (priority === 'high') {
    return colors.danger;
  }

  if (priority === 'medium') {
    return colors.warning;
  }

  return colors.success;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const { colors } = useAppTheme();
  const color = getPriorityColor(colors, priority);

  return (
    <Text style={[styles.badge, { backgroundColor: colors.cardSecondary, color }]}>
      {labels[priority]}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
});
