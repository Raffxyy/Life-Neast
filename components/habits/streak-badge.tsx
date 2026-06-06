import { StyleSheet, Text } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type StreakBadgeProps = {
  value: string;
};

export function StreakBadge({ value }: StreakBadgeProps) {
  const { colors } = useAppTheme();

  return <Text style={[styles.badge, { backgroundColor: colors.cardSecondary, color: colors.warning }]}>{value}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
