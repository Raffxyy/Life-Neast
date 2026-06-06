import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/store/themeStore';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];
type AccentName = 'primary' | 'success' | 'warning' | 'danger';

type ProgressCardProps = {
  title: string;
  value: string;
  description: string;
  progress: number;
  icon: MaterialIconName;
  accent: AccentName;
};

function getAccentColor(colors: ThemeColors, accent: AccentName) {
  return colors[accent];
}

export function ProgressCard({
  title,
  value,
  description,
  progress,
  icon,
  accent,
}: ProgressCardProps) {
  const { colors } = useAppTheme();
  const accentColor = getAccentColor(colors, accent);
  const clampedProgress = Math.max(0, Math.min(progress, 100));

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name={icon} size={18} color={accentColor} />
        </View>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text>
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
      <View style={[styles.track, { backgroundColor: colors.cardSecondary }]}>
        <View style={[styles.fill, { backgroundColor: accentColor, width: `${clampedProgress}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 12,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  value: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
  track: {
    borderRadius: 999,
    height: 8,
    marginTop: 4,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 999,
    height: '100%',
  },
});
