import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet } from 'react-native';

import { setThemePreference, useAppTheme } from '@/store/themeStore';

export function ThemeToggle() {
  const { colors, scheme } = useAppTheme();
  const nextTheme = scheme === 'dark' ? 'light' : 'dark';
  const iconName = scheme === 'dark' ? 'wb-sunny' : 'dark-mode';

  return (
    <Pressable
      accessibilityLabel={`Switch to ${nextTheme} mode`}
      accessibilityRole="button"
      onPress={() => setThemePreference(nextTheme)}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.cardSecondary,
          borderColor: colors.border,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
      ]}>
      <MaterialIcons name={iconName} size={21} color={scheme === 'dark' ? colors.warning : colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
