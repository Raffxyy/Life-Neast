import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authenticateWithBiometric } from '@/services/localAuthService';
import { useAppLockStore } from '@/store/appLockStore';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';

export function AppLockScreen() {
  const { colors } = useAppTheme();
  const unlockApp = useAppLockStore((state) => state.unlockApp);
  const signOut = useAuthStore((state) => state.signOut);

  async function handleUnlock() {
    const result = await authenticateWithBiometric();

    if (result.success) {
      unlockApp();
      router.replace('/(tabs)' as never);
      return;
    }

    if (!result.cancelled) {
      Alert.alert('Gagal membuka LifeNeast', result.error ?? 'Coba lagi.');
    }
  }

  async function handleLogout() {
    const result = await signOut();

    if (!result.success) {
      Alert.alert('Logout gagal', result.message ?? 'Coba lagi sebentar.');
      return;
    }

    router.replace('/(auth)/login' as never);
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.iconShell, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="lock" size={34} color={colors.primary} />
        </View>

        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>LifeNeast Terkunci</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Gunakan sidik jari atau PIN perangkat untuk membuka aplikasi.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={handleUnlock}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.primary, opacity: pressed ? 0.82 : 1 },
            ]}>
            <MaterialIcons name="fingerprint" size={22} color="#FFFFFF" />
            <Text style={styles.primaryText}>Buka dengan Sidik Jari</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <MaterialIcons name="logout" size={20} color={colors.danger} />
            <Text style={[styles.secondaryText, { color: colors.danger }]}>Logout</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 200,
  },
  content: {
    alignItems: 'center',
    flex: 1,
    gap: 24,
    justifyContent: 'center',
    padding: 24,
  },
  iconShell: {
    alignItems: 'center',
    borderRadius: 28,
    height: 84,
    justifyContent: 'center',
    width: 84,
  },
  copy: {
    alignItems: 'center',
    gap: 10,
    maxWidth: 320,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 21,
    textAlign: 'center',
  },
  actions: {
    gap: 12,
    width: '100%',
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 18,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  secondaryButton: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
