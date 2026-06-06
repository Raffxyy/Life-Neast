import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { useNotificationSettingsStore } from '@/store/notificationSettingsStore';
import { useAppTheme } from '@/store/themeStore';
import { Habit, NewHabitInput } from '@/types/habit';
import { DAILY_TARGET_DAYS } from '@/utils/habit';

type HabitFormModalProps = {
  visible: boolean;
  editingHabit?: Habit | null;
  onClose: () => void;
  onSubmit: (habit: NewHabitInput) => void;
};

function timeStringToDate(value: string) {
  const [rawHour, rawMinute] = value.split(':');
  const date = new Date();
  date.setHours(Number(rawHour) || 19, Number(rawMinute) || 0, 0, 0);
  return date;
}

function dateToTimeString(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function HabitFormModal({ visible, editingHabit, onClose, onSubmit }: HabitFormModalProps) {
  const { colors, scheme } = useAppTheme();
  const notificationSettings = useNotificationSettingsStore((state) => state.settings);
  const defaultReminderEnabled = notificationSettings.masterEnabled;
  const defaultReminderTime = notificationSettings.defaultHabitReminderTime;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('✅');
  const [category, setCategory] = useState('Personal');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('19:00');
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const isValid = name.trim().length > 0;
  const isEditing = Boolean(editingHabit);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description ?? '');
      setIcon(editingHabit.icon);
      setCategory(editingHabit.category);
      setReminderEnabled(editingHabit.reminderEnabled ?? false);
      setReminderTime(editingHabit.reminderTime ?? '19:00');
      setIsTimePickerVisible(false);
      return;
    }

    setName('');
    setDescription('');
    setIcon('✅');
    setCategory('Personal');
    setReminderEnabled(defaultReminderEnabled);
    setReminderTime(defaultReminderTime);
    setIsTimePickerVisible(false);
  }, [defaultReminderEnabled, defaultReminderTime, editingHabit, visible]);

  function resetForm() {
    setName('');
    setDescription('');
    setIcon('✅');
    setCategory('Personal');
    setReminderEnabled(defaultReminderEnabled);
    setReminderTime(defaultReminderTime);
    setIsTimePickerVisible(false);
  }

  function handleTimeChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setIsTimePickerVisible(false);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    setReminderTime(dateToTimeString(selectedDate));
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit({
      name,
      description,
      icon,
      category,
      targetDays: DAILY_TARGET_DAYS,
      reminderEnabled,
      reminderTime,
    });
    resetForm();
  }

  return (
    <Modal animationType="slide" onRequestClose={handleClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isEditing ? 'Edit habit' : 'Tambah habit'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Target V1 dibuat setiap hari agar tetap sederhana.
          </Text>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Nama habit</Text>
              <TextInput
                onChangeText={setName}
                placeholder="Contoh: Jalan kaki 10 menit"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={name}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Deskripsi</Text>
              <TextInput
                multiline
                onChangeText={setDescription}
                placeholder="Opsional"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={description}
              />
            </View>

            <View style={styles.twoColumn}>
              <View style={[styles.field, styles.columnField]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Emoji</Text>
                <TextInput
                  maxLength={4}
                  onChangeText={setIcon}
                  placeholder="✅"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={icon}
                />
              </View>

              <View style={[styles.field, styles.columnField]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori</Text>
                <TextInput
                  onChangeText={setCategory}
                  placeholder="Personal"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={category}
                />
              </View>
            </View>

            <View style={[styles.reminderBox, { backgroundColor: colors.cardSecondary }]}>
              <View style={styles.reminderHeader}>
                <View style={styles.reminderCopy}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Reminder</Text>
                  <Text style={[styles.reminderText, { color: colors.textPrimary }]}>
                    Ingatkan checklist habit setiap hari.
                  </Text>
                </View>
                <Switch
                  onValueChange={setReminderEnabled}
                  thumbColor="#FFFFFF"
                  trackColor={{ false: colors.border, true: colors.primary }}
                  value={reminderEnabled}
                />
              </View>

              {reminderEnabled ? (
                <Pressable
                  onPress={() => setIsTimePickerVisible(true)}
                  style={[styles.timeButton, { borderColor: colors.border }]}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Jam reminder</Text>
                  <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
                    {reminderTime}
                  </Text>
                </Pressable>
              ) : null}

              {isTimePickerVisible ? (
                <DateTimePicker
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  mode="time"
                  onChange={handleTimeChange}
                  themeVariant={scheme}
                  value={timeStringToDate(reminderTime)}
                />
              ) : null}
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={handleClose}
              style={[styles.secondaryButton, { borderColor: colors.border }]}>
              <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>Batal</Text>
            </Pressable>
            <Pressable
              disabled={!isValid}
              onPress={handleSubmit}
              style={[
                styles.primaryButton,
                {
                  backgroundColor: isValid ? colors.primary : colors.cardSecondary,
                },
              ]}>
              <Text style={styles.primaryText}>{isEditing ? 'Simpan' : 'Tambah'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    gap: 8,
    maxHeight: '94%',
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    borderRadius: 999,
    height: 4,
    marginBottom: 8,
    width: 44,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 20,
  },
  form: {
    gap: 14,
    paddingTop: 10,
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
    minHeight: 48,
    paddingHorizontal: 14,
  },
  textArea: {
    minHeight: 72,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 10,
  },
  columnField: {
    flex: 1,
  },
  reminderBox: {
    borderRadius: 18,
    gap: 12,
    padding: 14,
  },
  reminderHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  reminderCopy: {
    flex: 1,
    gap: 4,
  },
  reminderText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 18,
  },
  timeButton: {
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    padding: 12,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 18,
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 16,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  secondaryButton: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
