import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/store/themeStore';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];
type AccentName = 'primary' | 'success' | 'warning' | 'danger';

type SummaryCardProps = {
  title: string;
  value: string;
  detail: string;
  icon: MaterialIconName;
  accent: AccentName;
};

function getAccentColor(colors: ThemeColors, accent: AccentName) {
  return colors[accent];
}

export function SummaryCard({ title, value, detail, icon, accent }: SummaryCardProps) {
  const { colors } = useAppTheme();
  const accentColor = getAccentColor(colors, accent);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
        <MaterialIcons name={icon} size={18} color={accentColor} />
      </View>
      <Text style={[styles.title, { color: colors.textSecondary }]}>{title}</Text>
      <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
      <View style={[styles.accent, { backgroundColor: accentColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
    gap: 6,
    minHeight: 142,
    padding: 14,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 12,
    height: 34,
    justifyContent: 'center',
    marginBottom: 2,
    width: 34,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  value: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 28,
  },
  detail: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 16,
  },
  accent: {
    borderRadius: 999,
    height: 4,
    marginTop: 'auto',
    width: 34,
  },
});
