import { StyleSheet, Text } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type JournalTagProps = {
  label: string;
  active?: boolean;
};

export function JournalTag({ label, active = false }: JournalTagProps) {
  const { colors } = useAppTheme();

  return (
    <Text
      style={[
        styles.tag,
        {
          backgroundColor: active ? colors.primary : colors.cardSecondary,
          color: active ? '#FFFFFF' : colors.textSecondary,
        },
      ]}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
