import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { SectionHeader } from '@/components/layout/section-header';
import {
  authenticateWithBiometric,
  BiometricSupport,
  checkBiometricSupport,
  getBiometricLabel,
} from '@/services/localAuthService';
import { useAppLockStore } from '@/store/appLockStore';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';

const lockOptions = [
  { label: 'Langsung', value: 0 },
  { label: '1 menit', value: 1 },
  { label: '5 menit', value: 5 },
];

export function AppLockSettingsCard() {
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const appLockEnabled = useAppLockStore((state) => state.appLockEnabled);
  const lockAfterBackgroundMinutes = useAppLockStore(
    (state) => state.lockAfterBackgroundMinutes
  );
  const enableAppLock = useAppLockStore((state) => state.enableAppLock);
  const disableAppLock = useAppLockStore((state) => state.disableAppLock);
  const setLockAfterBackgroundMinutes = useAppLockStore(
    (state) => state.setLockAfterBackgroundMinutes
  );
  const [support, setSupport] = useState<BiometricSupport | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    void checkBiometricSupport()
      .then((result) => {
        if (isMounted) {
          setSupport(result);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsChecking(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const biometricLabel = getBiometricLabel(support?.supportedTypes);
  const isAvailable = support?.isAvailable === true;
  const helperText = getHelperText(support, biometricLabel);

  async function handleToggle(value: boolean) {
    if (!user) {
      Alert.alert('Session tidak aktif', 'Login ulang sebelum mengubah App Lock.');
      return;
    }

    if (value) {
      if (!isAvailable) {
        Alert.alert('App Lock belum tersedia', helperText);
        return;
      }

      setIsSaving(true);
      try {
        const result = await authenticateWithBiometric();

        if (!result.success) {
          if (!result.cancelled) {
            Alert.alert('App Lock gagal diaktifkan', result.error ?? 'Coba lagi.');
          }
          return;
        }

        await enableAppLock(user.id);
        Alert.alert('App Lock aktif', 'App Lock berhasil diaktifkan.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    Alert.alert('Matikan App Lock?', 'LifeNeast tidak akan meminta sidik jari saat dibuka.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Matikan',
        style: 'destructive',
        onPress: () => {
          setIsSaving(true);
          void disableAppLock(user.id).finally(() => setIsSaving(false));
        },
      },
    ]);
  }

  return (
    <View style={styles.section}>
      <SectionHeader title="Keamanan" />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <View style={styles.copy}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Kunci aplikasi dengan sidik jari
            </Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              Gunakan {biometricLabel} atau PIN perangkat untuk membuka LifeNeast.
            </Text>
          </View>
          <Switch
            disabled={isChecking || isSaving || !isAvailable}
            onValueChange={handleToggle}
            thumbColor="#FFFFFF"
            trackColor={{ false: colors.border, true: colors.primary }}
            value={appLockEnabled}
          />
        </View>

        <Text style={[styles.helper, { color: isAvailable ? colors.textSecondary : colors.warning }]}>
          {isChecking ? 'Memeriksa dukungan perangkat...' : helperText}
        </Text>

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Kunci setelah background</Text>
          <View style={styles.chipRow}>
            {lockOptions.map((option) => {
              const isActive = lockAfterBackgroundMinutes === option.value;

              return (
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  key={option.value}
                  onPress={() => void setLockAfterBackgroundMinutes(option.value)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                      borderColor: isActive ? colors.primary : colors.border,
                      opacity: isSaving ? 0.72 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.chipText,
                      { color: isActive ? '#FFFFFF' : colors.textSecondary },
                    ]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

function getHelperText(support: BiometricSupport | null, biometricLabel: string) {
  if (!support) {
    return 'Memeriksa dukungan perangkat...';
  }

  if (!support.hasHardware) {
    return 'Perangkat ini belum mendukung sidik jari/biometric.';
  }

  if (!support.isEnrolled) {
    return `Aktifkan ${biometricLabel} atau PIN di pengaturan HP untuk memakai fitur ini.`;
  }

  return `${biometricLabel} tersedia di perangkat ini.`;
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 16,
    padding: 16,
  },
  rowBetween: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  copy: {
    flex: 1,
    gap: 5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
  helper: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
  },
  group: {
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
