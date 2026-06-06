import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function SectionHeader({ title, actionLabel, onActionPress }: SectionHeaderProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {actionLabel ? (
        <Pressable
          accessibilityRole={onActionPress ? 'button' : undefined}
          disabled={!onActionPress}
          onPress={onActionPress}
          style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
          <Text style={[styles.action, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0,
  },
  action: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
});
