import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

export type TaskFilterValue = 'all' | 'today' | 'priority' | 'done';

type TaskFilterProps = {
  activeFilter: TaskFilterValue;
  onChange: (filter: TaskFilterValue) => void;
};

const filters: { label: string; value: TaskFilterValue }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Hari Ini', value: 'today' },
  { label: 'Prioritas', value: 'priority' },
  { label: 'Selesai', value: 'done' },
];

export function TaskFilter({ activeFilter, onChange }: TaskFilterProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      {filters.map((filter) => {
        const isActive = activeFilter === filter.value;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            key={filter.value}
            onPress={() => onChange(filter.value)}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: isActive ? colors.primary : colors.card,
                borderColor: isActive ? colors.primary : colors.border,
                opacity: pressed ? 0.82 : 1,
              },
            ]}>
            <Text style={[styles.label, { color: isActive ? '#FFFFFF' : colors.textSecondary }]}>
              {filter.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 10,
    rowGap: 10,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
