import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Screen } from '@/components/layout/screen';
import { getAppSettings, updateAppSettings } from '@/services/settingsService';
import { useAppTheme } from '@/store/themeStore';
import { AppSettings } from '@/types/settings';

export default function AdminSettingsScreen() {
  const { colors } = useAppTheme();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [appName, setAppName] = useState('LifeNeast');
  const [supportEmail, setSupportEmail] = useState('');
  const [appVersion, setAppVersion] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [allowRegistration, setAllowRegistration] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSettings() {
      setIsLoading(true);
      setError(null);

      const { data, error: settingsError } = await getAppSettings();

      if (!isMounted) {
        return;
      }

      if (settingsError || !data) {
        setError(
          settingsError?.message ??
            'App settings belum tersedia. Jalankan SQL app_settings terlebih dahulu.'
        );
        setIsLoading(false);
        return;
      }

      setSettings(data);
      setAppName(data.app_name);
      setSupportEmail(data.support_email ?? '');
      setAppVersion(data.app_version ?? '');
      setMaintenanceMode(data.maintenance_mode);
      setAllowRegistration(data.allow_registration);
      setIsLoading(false);
    }

    void loadSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    const { data, error: updateError } = await updateAppSettings({
      app_name: appName,
      support_email: supportEmail,
      app_version: appVersion,
      maintenance_mode: maintenanceMode,
      allow_registration: allowRegistration,
    });

    if (updateError || !data) {
      setError(updateError?.message ?? 'Gagal menyimpan pengaturan.');
      setIsSaving(false);
      return;
    }

    setSettings(data);
    setSuccessMessage('Pengaturan aplikasi berhasil disimpan.');
    setIsSaving(false);
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <MaterialIcons name="arrow-back" size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>Admin Settings</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Pengaturan Aplikasi</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Konfigurasi non-sensitive untuk tampilan dan akses LifeNeast.
          </Text>
        </View>
      </View>

      {isLoading ? (
        <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>
            Memuat pengaturan...
          </Text>
        </View>
      ) : (
        <>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Identitas App</Text>
            <SettingsInput
              label="App name"
              onChangeText={setAppName}
              placeholder="LifeNeast"
              value={appName}
            />
            <SettingsInput
              autoCapitalize="none"
              keyboardType="email-address"
              label="Support email"
              onChangeText={setSupportEmail}
              placeholder="support@lifeneast.app"
              value={supportEmail}
            />
            <SettingsInput
              label="App version"
              onChangeText={setAppVersion}
              placeholder="1.0.0"
              value={appVersion}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Akses & Fitur</Text>
            <SettingsSwitch
              description="Jika aktif, app bisa menampilkan pesan maintenance untuk user."
              label="Maintenance mode"
              onValueChange={setMaintenanceMode}
              value={maintenanceMode}
            />
            <SettingsSwitch
              description="Kontrol registrasi user baru dari sisi konfigurasi app."
              label="Allow registration"
              onValueChange={setAllowRegistration}
              value={allowRegistration}
            />
          </View>

          {error ? <Text style={[styles.feedback, { color: colors.danger }]}>{error}</Text> : null}
          {successMessage ? (
            <Text style={[styles.feedback, { color: colors.success }]}>{successMessage}</Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSaving}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveButton,
              {
                backgroundColor: isSaving ? colors.cardSecondary : colors.primary,
                opacity: pressed ? 0.84 : 1,
              },
            ]}>
            <Text style={styles.saveText}>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}</Text>
          </Pressable>

          {settings?.updated_at ? (
            <Text style={[styles.updatedAt, { color: colors.textSecondary }]}>
              Terakhir diubah: {new Date(settings.updated_at).toLocaleString('id-ID')}
            </Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function SettingsInput({
  autoCapitalize,
  keyboardType,
  label,
  onChangeText,
  placeholder,
  value,
}: {
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address';
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.input,
          {
            backgroundColor: colors.cardSecondary,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        value={value}
      />
    </View>
  );
}

function SettingsSwitch({
  description,
  label,
  onValueChange,
  value,
}: {
  description: string;
  label: string;
  onValueChange: (value: boolean) => void;
  value: boolean;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>{label}</Text>
        <Text style={[styles.switchDescription, { color: colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <Switch
        onValueChange={onValueChange}
        thumbColor="#FFFFFF"
        trackColor={{ false: colors.border, true: colors.primary }}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 8,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 21,
  },
  stateCard: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 18,
  },
  stateText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
    textAlign: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0,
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
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    justifyContent: 'space-between',
  },
  switchText: {
    flex: 1,
    gap: 4,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  switchDescription: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 18,
  },
  feedback: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 19,
  },
  saveButton: {
    alignItems: 'center',
    borderRadius: 16,
    justifyContent: 'center',
    minHeight: 52,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  updatedAt: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    textAlign: 'center',
  },
});
