import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Alert, AppState, LogBox, StyleSheet, Text, View } from 'react-native';
import 'react-native-reanimated';

import { AppLockScreen } from '@/components/security/AppLockScreen';
import { authenticateWithBiometric, checkBiometricSupport } from '@/services/localAuthService';
import { useAppLockStore } from '@/store/appLockStore';
import { useAuthStore } from '@/store/authStore';
import { useNotificationSettingsStore } from '@/store/notificationSettingsStore';
import { useAppTheme } from '@/store/themeStore';
import { cleanupRemovedFeatureStorage } from '@/utils/legacyStorageCleanup';

export const unstable_settings = {
  anchor: '(tabs)',
};

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  '`expo-notifications` functionality is not fully supported in Expo Go',
]);

export default function RootLayout() {
  const { colors, scheme } = useAppTheme();
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthLoading = useAuthStore((state) => state.isAuthLoading);
  const isProfileLoading = useAuthStore((state) => state.isProfileLoading);
  const session = useAuthStore((state) => state.session);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const authError = useAuthStore((state) => state.error);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const appLockEnabled = useAppLockStore((state) => state.appLockEnabled);
  const isUnlocked = useAppLockStore((state) => state.isUnlocked);
  const isCheckingLock = useAppLockStore((state) => state.isCheckingLock);
  const lockAfterBackgroundMinutes = useAppLockStore(
    (state) => state.lockAfterBackgroundMinutes
  );
  const biometricPromptDismissed = useAppLockStore(
    (state) => state.biometricPromptDismissed
  );
  const enableAppLock = useAppLockStore((state) => state.enableAppLock);
  const lockApp = useAppLockStore((state) => state.lockApp);
  const markBiometricPromptDismissed = useAppLockStore(
    (state) => state.markBiometricPromptDismissed
  );
  const promptShownRef = useRef<string | null>(null);
  const lastBackgroundAtRef = useRef<number | null>(null);
  const hydrateNotificationSettings = useNotificationSettingsStore(
    (state) => state.hydrateSettings
  );
  const navigationTheme = {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(scheme === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: colors.background,
      border: colors.border,
      card: colors.card,
      primary: colors.primary,
      text: colors.textPrimary,
    },
  };

  useEffect(() => {
    void cleanupRemovedFeatureStorage();
    initializeAuth();
    void hydrateNotificationSettings();
  }, [hydrateNotificationSettings, initializeAuth]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        lastBackgroundAtRef.current = Date.now();
        return;
      }

      if (nextState !== 'active' || !session || !profile || !appLockEnabled || !isUnlocked) {
        return;
      }

      const lastBackgroundAt = lastBackgroundAtRef.current;

      if (!lastBackgroundAt) {
        return;
      }

      const elapsedMinutes = (Date.now() - lastBackgroundAt) / 60000;

      if (elapsedMinutes >= lockAfterBackgroundMinutes) {
        lockApp();
      }
    });

    return () => subscription.remove();
  }, [appLockEnabled, isUnlocked, lockAfterBackgroundMinutes, lockApp, profile, session]);

  useEffect(() => {
    if (
      !user ||
      !profile ||
      isAuthLoading ||
      isProfileLoading ||
      isCheckingLock ||
      appLockEnabled ||
      biometricPromptDismissed
    ) {
      return;
    }

    if (promptShownRef.current === user.id) {
      return;
    }

    promptShownRef.current = user.id;

    void maybePromptAppLock(user.id, enableAppLock, markBiometricPromptDismissed);
  }, [
    appLockEnabled,
    biometricPromptDismissed,
    enableAppLock,
    isAuthLoading,
    isCheckingLock,
    isProfileLoading,
    markBiometricPromptDismissed,
    profile,
    user,
  ]);

  const shouldShowLoading =
    !isInitialized ||
    isAuthLoading ||
    isProfileLoading ||
    isCheckingLock ||
    Boolean(session && !profile && !authError);

  const shouldShowAppLock =
    !shouldShowLoading && Boolean(session && profile && appLockEnabled && !isUnlocked);

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <AuthRedirect />
      {shouldShowLoading ? <LoadingOverlay /> : null}
      {shouldShowAppLock ? <AppLockScreen /> : null}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

async function maybePromptAppLock(
  userId: string,
  enableAppLock: (userId: string) => Promise<void>,
  markBiometricPromptDismissed: (userId: string) => Promise<void>
) {
  const legacyDismissed = await AsyncStorage.getItem(
    `lifeneast:${userId}:biometric-prompt-dismissed`
  );

  if (legacyDismissed === 'true') {
    await markBiometricPromptDismissed(userId);
    return;
  }

  const support = await checkBiometricSupport();

  if (!support.isAvailable) {
    return;
  }

  Alert.alert(
    'Aktifkan buka cepat?',
    'Gunakan sidik jari untuk membuka LifeNeast lebih cepat di perangkat ini.',
    [
      {
        text: 'Nanti saja',
        style: 'cancel',
        onPress: () => {
          void AsyncStorage.setItem(`lifeneast:${userId}:biometric-prompt-dismissed`, 'true');
          void markBiometricPromptDismissed(userId);
        },
      },
      {
        text: 'Aktifkan',
        onPress: () => {
          void authenticateWithBiometric().then(async (result) => {
            if (!result.success) {
              if (!result.cancelled) {
                Alert.alert('App Lock gagal diaktifkan', result.error ?? 'Coba lagi.');
              }
              return;
            }

            await enableAppLock(userId);
            Alert.alert('App Lock aktif', 'App Lock berhasil diaktifkan.');
          });
        },
      },
    ]
  );
}

function AuthRedirect() {
  const segments = useSegments();
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthLoading = useAuthStore((state) => state.isAuthLoading);
  const isProfileLoading = useAuthStore((state) => state.isProfileLoading);
  const authError = useAuthStore((state) => state.error);

  useEffect(() => {
    if (
      !isInitialized ||
      isAuthLoading ||
      isProfileLoading ||
      (session && !profile && !authError)
    ) {
      return;
    }

    const firstSegment = segments[0] as string | undefined;
    const isAuthRoute = firstSegment === '(auth)';

    if (!session && !isAuthRoute) {
      router.replace('/(auth)/login' as never);
      return;
    }

    if (session && isAuthRoute) {
      router.replace('/(tabs)' as never);
    }
  }, [authError, isAuthLoading, isInitialized, isProfileLoading, profile, segments, session]);

  return null;
}

function LoadingOverlay() {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.primary} />
      <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Menyiapkan sesi...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    zIndex: 50,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
  },
});
