import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';

export default function AdminLayout() {
  const { colors } = useAppTheme();
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthLoading = useAuthStore((state) => state.isAuthLoading);
  const isProfileLoading = useAuthStore((state) => state.isProfileLoading);
  const isSessionRestored = useAuthStore((state) => state.isSessionRestored);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const authError = useAuthStore((state) => state.error);
  const isActive = profile?.is_active === true;
  const isGuardLoading =
    !isSessionRestored ||
    !isInitialized ||
    isAuthLoading ||
    isProfileLoading ||
    Boolean(session && !profile && !authError);

  useEffect(() => {
    if (isGuardLoading) {
      return;
    }

    if (!session) {
      router.replace('/(auth)/login' as never);
      return;
    }

    if (!isAdmin || !isActive) {
      router.replace('/(tabs)' as never);
    }
  }, [isActive, isAdmin, isGuardLoading, session]);

  if (isGuardLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Memeriksa akses...</Text>
      </View>
    );
  }

  if (!session) {
    return null;
  }

  if (!isAdmin || !isActive) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="users" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
    marginTop: 12,
  },
});
