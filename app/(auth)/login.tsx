import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/auth/AuthForm';
import { Screen } from '@/components/layout/screen';
import { useAuthStore } from '@/store/authStore';
import { AuthCredentials } from '@/types/auth';

export default function LoginScreen() {
  const signIn = useAuthStore((state) => state.signIn);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(credentials: AuthCredentials) {
    clearError();
    setMessage(null);
    const result = await signIn(credentials);

    if (result.success) {
      router.replace('/(tabs)' as never);
      return;
    }

    setMessage(result.message ?? null);
  }

  return (
    <Screen contentBottomPadding={48}>
      <View style={styles.container}>
        <AuthForm
          error={error}
          footerActionLabel="Daftar"
          footerHref="/(auth)/register"
          footerText="Belum punya akun?"
          isLoading={isLoading}
          message={message}
          mode="login"
          onSubmit={handleSubmit}
          submitLabel="Masuk"
          subtitle="Masuk untuk membuka Life OS pribadi kamu."
          title="Selamat datang"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 640,
  },
});
