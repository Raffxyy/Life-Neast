import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { AuthCredentials } from '@/types/auth';

type AuthFormProps = {
  title: string;
  subtitle: string;
  submitLabel: string;
  footerText: string;
  footerActionLabel: string;
  footerHref: string;
  isLoading: boolean;
  error?: string | null;
  message?: string | null;
  mode: 'login' | 'register';
  onSubmit: (credentials: AuthCredentials) => Promise<void>;
};

export function AuthForm({
  title,
  subtitle,
  submitLabel,
  footerText,
  footerActionLabel,
  footerHref,
  isLoading,
  error,
  message,
  mode,
  onSubmit,
}: AuthFormProps) {
  const { colors } = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isDisabled = isLoading || isSubmitting;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async function handleSubmit() {
    if (isDisabled) {
      return;
    }

    const normalizedEmail = email.trim();

    if (!normalizedEmail || !password) {
      setLocalError('Email dan password wajib diisi.');
      return;
    }

    if (!emailPattern.test(normalizedEmail)) {
      setLocalError('Format email belum valid.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }

    setLocalError(null);
    setIsSubmitting(true);

    try {
      await onSubmit({ email: normalizedEmail, password });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>LifeNeast V2.1</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="contoh@email.com"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: colors.cardSecondary,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            value={email}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
          <View
            style={[
              styles.passwordInputWrap,
              {
                backgroundColor: colors.cardSecondary,
                borderColor: colors.border,
              },
            ]}>
            <TextInput
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              onChangeText={setPassword}
              placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Password akun'}
              placeholderTextColor={colors.textSecondary}
              secureTextEntry={!isPasswordVisible}
              style={[styles.passwordInput, { color: colors.textPrimary }]}
              value={password}
            />
            <Pressable
              accessibilityLabel={
                isPasswordVisible ? 'Sembunyikan password' : 'Tampilkan password'
              }
              accessibilityRole="button"
              onPress={() => setIsPasswordVisible((current) => !current)}
              style={({ pressed }) => [styles.passwordToggle, { opacity: pressed ? 0.7 : 1 }]}>
              <MaterialIcons
                color={colors.textSecondary}
                name={isPasswordVisible ? 'visibility-off' : 'visibility'}
                size={21}
              />
            </Pressable>
          </View>
        </View>

        {localError || error || message ? (
          <Text
            style={[
              styles.feedback,
              { color: localError || error ? colors.danger : colors.success },
            ]}>
            {localError ?? error ?? message}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isDisabled}
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: isDisabled ? colors.cardSecondary : colors.primary,
              opacity: pressed ? 0.84 : 1,
            },
          ]}>
          <Text style={styles.primaryText}>
            {isLoading || isSubmitting ? 'Memproses...' : submitLabel}
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>{footerText}</Text>
        <Link href={footerHref as never} asChild>
          <Pressable accessibilityRole="link">
            <Text style={[styles.footerAction, { color: colors.primary }]}>
              {footerActionLabel}
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    gap: 22,
    padding: 22,
  },
  header: {
    gap: 8,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 21,
  },
  form: {
    gap: 14,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: '700',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  passwordInputWrap: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 50,
    paddingLeft: 14,
    paddingRight: 6,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    minHeight: 50,
    paddingRight: 8,
  },
  passwordToggle: {
    alignItems: 'center',
    borderRadius: 14,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  feedback: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 16,
    minHeight: 50,
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  footerText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
  footerAction: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
