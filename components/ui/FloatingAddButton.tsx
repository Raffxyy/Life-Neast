import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type FloatingAddButtonProps = {
  accessibilityLabel?: string;
  onPress: () => void;
};

export function FloatingAddButton({ accessibilityLabel = 'Tambah item', onPress }: FloatingAddButtonProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.primary,
          borderColor: colors.background,
          shadowColor: colors.primary,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
      ]}>
      <MaterialIcons name="add" size={26} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 999,
    bottom: 28,
    elevation: 10,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: 56,
    zIndex: 20,
  },
});
