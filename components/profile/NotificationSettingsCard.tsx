import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { SectionHeader } from '@/components/layout/section-header';
import { useNotificationSettingsStore } from '@/store/notificationSettingsStore';
import { useAppTheme } from '@/store/themeStore';
import { GoalReminderFrequency } from '@/types/goal';
import { TaskReminderMinutes } from '@/types/notificationSettings';

const taskReminderOptions: { label: string; value: TaskReminderMinutes }[] = [
  { label: '5 menit', value: 5 },
  { label: '15 menit', value: 15 },
  { label: '30 menit', value: 30 },
  { label: '1 jam', value: 60 },
];

const frequencyOptions: { label: string; value: GoalReminderFrequency }[] = [
  { label: 'Harian', value: 'daily' },
  { label: 'Mingguan', value: 'weekly' },
  { label: 'Bulanan', value: 'monthly' },
];

const dayOptions = [
  { label: 'Min', value: 0 },
  { label: 'Sen', value: 1 },
  { label: 'Sel', value: 2 },
  { label: 'Rab', value: 3 },
  { label: 'Kam', value: 4 },
  { label: 'Jum', value: 5 },
  { label: 'Sab', value: 6 },
];

type TimeField = 'habit' | 'goal' | 'journal';

function timeStringToDate(value: string) {
  const [rawHour, rawMinute] = value.split(':');
  const date = new Date();
  date.setHours(Number(rawHour) || 0, Number(rawMinute) || 0, 0, 0);
  return date;
}

function dateToTimeString(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function NotificationSettingsCard() {
  const { colors, scheme } = useAppTheme();
  const settings = useNotificationSettingsStore((state) => state.settings);
  const isSaving = useNotificationSettingsStore((state) => state.isSaving);
  const error = useNotificationSettingsStore((state) => state.error);
  const updateSettings = useNotificationSettingsStore((state) => state.updateSettings);
  const cancelAllScheduledNotifications = useNotificationSettingsStore(
    (state) => state.cancelAllScheduledNotifications
  );
  const [timeField, setTimeField] = useState<TimeField | null>(null);

  function getPickerValue() {
    if (timeField === 'habit') {
      return timeStringToDate(settings.defaultHabitReminderTime);
    }

    if (timeField === 'goal') {
      return timeStringToDate(settings.defaultGoalReminderTime);
    }

    return timeStringToDate(settings.journalReminderTime);
  }

  function handleTimeChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setTimeField(null);
    }

    if (event.type === 'dismissed' || !selectedDate || !timeField) {
      return;
    }

    const nextTime = dateToTimeString(selectedDate);

    if (timeField === 'habit') {
      void updateSettings({ defaultHabitReminderTime: nextTime });
      return;
    }

    if (timeField === 'goal') {
      void updateSettings({ defaultGoalReminderTime: nextTime });
      return;
    }

    void updateSettings({ journalReminderTime: nextTime });
  }

  function handleCancelAll() {
    Alert.alert(
      'Batalkan semua reminder?',
      'Semua notifikasi yang sudah dijadwalkan di HP ini akan dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Batalkan',
          style: 'destructive',
          onPress: () => {
            void cancelAllScheduledNotifications();
          },
        },
      ]
    );
  }

  return (
    <View style={styles.section}>
      <SectionHeader title="Notification Settings" />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <View style={styles.copy}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Reminder aktif</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              Kontrol default reminder untuk fitur LifeNeast.
            </Text>
          </View>
          <Switch
            onValueChange={(value) => void updateSettings({ masterEnabled: value })}
            thumbColor="#FFFFFF"
            trackColor={{ false: colors.border, true: colors.primary }}
            value={settings.masterEnabled}
          />
        </View>

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Default task reminder</Text>
          <View style={styles.chipRow}>
            {taskReminderOptions.map((option) => {
              const isActive = settings.defaultTaskReminderMinutes === option.value;

              return (
                <Pressable
                  disabled={isSaving}
                  key={option.value}
                  onPress={() =>
                    void updateSettings({ defaultTaskReminderMinutes: option.value })
                  }
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                      borderColor: isActive ? colors.primary : colors.border,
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

        <View style={styles.twoColumn}>
          <TimeButton
            label="Default habit"
            onPress={() => setTimeField('habit')}
            value={settings.defaultHabitReminderTime}
          />
          <TimeButton
            label="Jurnal harian"
            onPress={() => setTimeField('journal')}
            value={settings.journalReminderTime}
          />
        </View>

        <View style={[styles.softBox, { backgroundColor: colors.cardSecondary }]}>
          <View style={styles.rowBetween}>
            <View style={styles.copy}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Reminder jurnal</Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>
                Ingatkan menulis jurnal singkat setiap malam.
              </Text>
            </View>
            <Switch
              onValueChange={(value) => void updateSettings({ journalReminderEnabled: value })}
              thumbColor="#FFFFFF"
              trackColor={{ false: colors.border, true: colors.primary }}
              value={settings.journalReminderEnabled}
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Default goal reminder</Text>
          <View style={styles.chipRow}>
            {frequencyOptions.map((option) => {
              const isActive = settings.defaultGoalReminderFrequency === option.value;

              return (
                <Pressable
                  disabled={isSaving}
                  key={option.value}
                  onPress={() =>
                    void updateSettings({ defaultGoalReminderFrequency: option.value })
                  }
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                      borderColor: isActive ? colors.primary : colors.border,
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

        {settings.defaultGoalReminderFrequency === 'weekly' ? (
          <View style={styles.chipRow}>
            {dayOptions.map((option) => {
              const isActive = settings.defaultGoalReminderDay === option.value;

              return (
                <Pressable
                  disabled={isSaving}
                  key={option.value}
                  onPress={() => void updateSettings({ defaultGoalReminderDay: option.value })}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                      borderColor: isActive ? colors.primary : colors.border,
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
        ) : null}

        {settings.defaultGoalReminderFrequency === 'monthly' ? (
          <View style={styles.group}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tanggal bulanan</Text>
            <TextInput
              keyboardType="numeric"
              maxLength={2}
              onChangeText={(value) =>
                void updateSettings({ defaultGoalReminderDate: Number(value) || 1 })
              }
              placeholder="1"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.cardSecondary,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              value={String(settings.defaultGoalReminderDate)}
            />
          </View>
        ) : null}

        <TimeButton
          label="Jam goal reminder"
          onPress={() => setTimeField('goal')}
          value={settings.defaultGoalReminderTime}
        />

        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          onPress={handleCancelAll}
          style={({ pressed }) => [
            styles.cancelButton,
            { borderColor: colors.border, opacity: pressed ? 0.82 : 1 },
          ]}>
          <Text style={[styles.cancelText, { color: colors.danger }]}>
            Cancel all scheduled notifications
          </Text>
        </Pressable>

        {timeField ? (
          <DateTimePicker
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            mode="time"
            onChange={handleTimeChange}
            themeVariant={scheme}
            value={getPickerValue()}
          />
        ) : null}
      </View>
    </View>
  );
}

function TimeButton({
  label,
  onPress,
  value,
}: {
  label: string;
  onPress: () => void;
  value: string;
}) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.timeButton,
        { backgroundColor: colors.cardSecondary, borderColor: colors.border },
      ]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.timeValue, { color: colors.textPrimary }]}>{value}</Text>
    </Pressable>
  );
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
  dayChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 44,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 10,
  },
  timeButton: {
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    minHeight: 64,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  softBox: {
    borderRadius: 16,
    padding: 14,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: '800',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  error: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
  },
  cancelButton: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
