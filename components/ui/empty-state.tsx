import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
  compact?: boolean;
};

export function EmptyState({ title, description, icon = 'task-alt', compact = false }: EmptyStateProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        compact && styles.compactContainer,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <View
        style={[
          styles.iconWrap,
          compact && styles.compactIconWrap,
          { backgroundColor: colors.cardSecondary },
        ]}>
        <MaterialIcons name={icon} size={compact ? 20 : 24} color={colors.primary} />
      </View>
      <Text style={[styles.title, compact && styles.compactTitle, { color: colors.textPrimary }]}>
        {title}
      </Text>
      <Text
        style={[
          styles.description,
          compact && styles.compactDescription,
          { color: colors.textSecondary },
        ]}>
        {description}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  compactContainer: {
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 18,
    height: 48,
    justifyContent: 'center',
    marginBottom: 4,
    width: 48,
  },
  compactIconWrap: {
    borderRadius: 14,
    height: 40,
    width: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
  },
  compactTitle: {
    fontSize: 16,
  },
  description: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 20,
    textAlign: 'center',
  },
  compactDescription: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'left',
  },
});
