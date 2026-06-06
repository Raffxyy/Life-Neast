import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type FeatureIntroCardProps = {
  label?: string;
  title: string;
  description: string;
};

export function FeatureIntroCard({
  label = 'LifeNeast V1',
  title,
  description,
}: FeatureIntroCardProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}>
      <Text
        style={[
          styles.label,
          {
            backgroundColor: colors.cardSecondary,
            color: colors.primary,
          },
        ]}>
        {label}
      </Text>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  label: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 34,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
});
