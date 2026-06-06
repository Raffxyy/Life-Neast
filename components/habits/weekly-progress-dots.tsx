import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type WeeklyProgressDotsProps = {
  days: boolean[];
};

const dayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function WeeklyProgressDots({ days }: WeeklyProgressDotsProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      {dayLabels.map((label, index) => {
        const isDone = Boolean(days[index]);

        return (
          <View key={label} style={styles.day}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isDone ? colors.success : colors.cardSecondary,
                  borderColor: isDone ? colors.success : colors.border,
                },
              ]}
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    borderRadius: 999,
    borderWidth: 1,
    height: 11,
    width: 11,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
