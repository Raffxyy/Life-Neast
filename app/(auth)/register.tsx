import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/auth/AuthForm';
import { Screen } from '@/components/layout/screen';
import { useAuthStore } from '@/store/authStore';
import { AuthCredentials } from '@/types/auth';

export default function RegisterScreen() {
  const signUp = useAuthStore((state) => state.signUp);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(credentials: AuthCredentials) {
    clearError();
    setMessage(null);
    const result = await signUp(credentials);

    if (result.success && !result.message) {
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
          footerActionLabel="Masuk"
          footerHref="/(auth)/login"
          footerText="Sudah punya akun?"
          isLoading={isLoading}
          message={message}
          mode="register"
          onSubmit={handleSubmit}
          submitLabel="Buat akun"
          subtitle="Buat akun untuk mulai menyimpan workspace LifeNeast kamu."
          title="Buat akun baru"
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
