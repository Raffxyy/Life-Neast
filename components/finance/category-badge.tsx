import { StyleSheet, Text } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type CategoryBadgeProps = {
  label: string;
};

export function CategoryBadge({ label }: CategoryBadgeProps) {
  const { colors } = useAppTheme();

  return (
    <Text style={[styles.badge, { backgroundColor: colors.cardSecondary, color: colors.textSecondary }]}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
});
