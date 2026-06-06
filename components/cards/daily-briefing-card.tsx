import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type DailyBriefingCardProps = {
  title: string;
  description: string;
};

export function DailyBriefingCard({ title, description }: DailyBriefingCardProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.cardSecondary, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.card }]}>
        <MaterialIcons name="auto-awesome" size={20} color={colors.primary} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'flex-start',
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 14,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  content: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0,
  },
  description: {
    fontSize: 14,
    letterSpacing: 0,
    lineHeight: 21,
  },
});
