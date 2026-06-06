import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useNotificationSettingsStore } from '@/store/notificationSettingsStore';
import { useAppTheme } from '@/store/themeStore';
import { Goal, GoalReminderFrequency, NewGoalInput } from '@/types/goal';
import { formatDate } from '@/utils/date';

type GoalFormModalProps = {
  visible: boolean;
  editingGoal?: Goal | null;
  onClose: () => void;
  onSubmit: (goal: NewGoalInput) => void;
};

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

function addMonths(date: Date, amount: number) {
  const nextDate = new Date(date);
  nextDate.setMonth(nextDate.getMonth() + amount);
  return nextDate;
}

function parseNumber(value: string) {
  const numericText = value.replace(/[^\d]/g, '');
  return Number(numericText);
}

function timeStringToDate(value: string) {
  const [rawHour, rawMinute] = value.split(':');
  const date = new Date();
  date.setHours(Number(rawHour) || 19, Number(rawMinute) || 0, 0, 0);
  return date;
}

function dateToTimeString(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function GoalFormModal({
  visible,
  editingGoal,
  onClose,
  onSubmit,
}: GoalFormModalProps) {
  const { colors, scheme } = useAppTheme();
  const notificationSettings = useNotificationSettingsStore((state) => state.settings);
  const defaultReminderEnabled = notificationSettings.masterEnabled;
  const defaultGoalReminderFrequency = notificationSettings.defaultGoalReminderFrequency;
  const defaultGoalReminderDay = notificationSettings.defaultGoalReminderDay;
  const defaultGoalReminderDate = notificationSettings.defaultGoalReminderDate;
  const defaultGoalReminderTime = notificationSettings.defaultGoalReminderTime;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [targetValue, setTargetValue] = useState('');
  const [deadline, setDeadline] = useState(addMonths(new Date(), 1));
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderFrequency, setReminderFrequency] = useState<GoalReminderFrequency>('weekly');
  const [reminderDay, setReminderDay] = useState(5);
  const [reminderDate, setReminderDate] = useState('1');
  const [reminderTime, setReminderTime] = useState('19:00');
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);

  const parsedTargetValue = parseNumber(targetValue);
  const parsedReminderDate = Math.max(1, Math.min(parseNumber(reminderDate) || 1, 31));
  const isValid = title.trim().length > 0 && parsedTargetValue > 0;
  const isEditing = Boolean(editingGoal);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description ?? '');
      setCategory(editingGoal.category);
      setTargetValue(String(editingGoal.targetValue));
      setDeadline(new Date(editingGoal.deadline ?? addMonths(new Date(), 1)));
      setReminderEnabled(editingGoal.reminderEnabled ?? false);
      setReminderFrequency(editingGoal.reminderFrequency ?? 'weekly');
      setReminderDay(editingGoal.reminderDay ?? 5);
      setReminderDate(String(editingGoal.reminderDate ?? 1));
      setReminderTime(editingGoal.reminderTime ?? '19:00');
      setIsPickerVisible(false);
      setIsTimePickerVisible(false);
      return;
    }

    setTitle('');
    setDescription('');
    setCategory('Personal');
    setTargetValue('');
    setDeadline(addMonths(new Date(), 1));
    setIsPickerVisible(false);
    setReminderEnabled(defaultReminderEnabled);
    setReminderFrequency(defaultGoalReminderFrequency);
    setReminderDay(defaultGoalReminderDay);
    setReminderDate(String(defaultGoalReminderDate));
    setReminderTime(defaultGoalReminderTime);
    setIsTimePickerVisible(false);
  }, [
    defaultGoalReminderDate,
    defaultGoalReminderDay,
    defaultGoalReminderFrequency,
    defaultGoalReminderTime,
    defaultReminderEnabled,
    editingGoal,
    visible,
  ]);

  function resetForm() {
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setTargetValue('');
    setDeadline(addMonths(new Date(), 1));
    setIsPickerVisible(false);
    setReminderEnabled(defaultReminderEnabled);
    setReminderFrequency(defaultGoalReminderFrequency);
    setReminderDay(defaultGoalReminderDay);
    setReminderDate(String(defaultGoalReminderDate));
    setReminderTime(defaultGoalReminderTime);
    setIsTimePickerVisible(false);
  }

  function handleDeadlineChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setIsPickerVisible(false);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    setDeadline(selectedDate);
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

    const payload: NewGoalInput = {
      title,
      description,
      category,
      type: 'money',
      targetValue: parsedTargetValue,
      deadline: deadline.toISOString(),
      reminderEnabled,
      reminderFrequency,
      reminderDay,
      reminderDate: parsedReminderDate,
      reminderTime,
    };

    if (!isEditing) {
      payload.currentValue = 0;
    }

    onSubmit(payload);
    resetForm();
  }

  return (
    <Modal animationType="slide" onRequestClose={handleClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isEditing ? 'Edit goal' : 'Tambah goal'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Tentukan target tabungan dan reminder isi tabungan.
          </Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Judul</Text>
                <TextInput
                  onChangeText={setTitle}
                  placeholder="Contoh: Dana darurat"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={title}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Target Tabungan</Text>
                <TextInput
                  keyboardType="numeric"
                  onChangeText={setTargetValue}
                  placeholder="1000000"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={targetValue}
                />
              </View>

              <View style={styles.twoColumn}>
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

                <Pressable
                  onPress={() => setIsPickerVisible(true)}
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                    },
                  ]}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Deadline</Text>
                  <Text style={[styles.dateValue, { color: colors.textPrimary }]}>
                    {formatDate(deadline, { short: true, withYear: true })}
                  </Text>
                </Pressable>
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

              <View style={[styles.reminderBox, { backgroundColor: colors.cardSecondary }]}>
                <View style={styles.reminderHeader}>
                  <View style={styles.reminderCopy}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>
                      Reminder Tabungan
                    </Text>
                    <Text style={[styles.reminderText, { color: colors.textPrimary }]}>
                      Ingatkan untuk menambah uang ke target ini.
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
                  <View style={styles.reminderControls}>
                    <View style={styles.chipRow}>
                      {frequencyOptions.map((option) => {
                        const isActive = reminderFrequency === option.value;

                        return (
                          <Pressable
                            key={option.value}
                            onPress={() => setReminderFrequency(option.value)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: isActive ? colors.primary : colors.card,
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

                    {reminderFrequency === 'weekly' ? (
                      <View style={styles.chipRow}>
                        {dayOptions.map((option) => {
                          const isActive = reminderDay === option.value;

                          return (
                            <Pressable
                              key={option.value}
                              onPress={() => setReminderDay(option.value)}
                              style={[
                                styles.dayChip,
                                {
                                  backgroundColor: isActive ? colors.primary : colors.card,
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

                    {reminderFrequency === 'monthly' ? (
                      <View style={styles.field}>
                        <Text style={[styles.label, { color: colors.textSecondary }]}>
                          Tanggal bulanan
                        </Text>
                        <TextInput
                          keyboardType="numeric"
                          maxLength={2}
                          onChangeText={setReminderDate}
                          placeholder="1"
                          placeholderTextColor={colors.textSecondary}
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.card,
                              borderColor: colors.border,
                              color: colors.textPrimary,
                            },
                          ]}
                          value={reminderDate}
                        />
                      </View>
                    ) : null}

                    <Pressable
                      onPress={() => setIsTimePickerVisible(true)}
                      style={[styles.timeButton, { borderColor: colors.border }]}>
                      <Text style={[styles.label, { color: colors.textSecondary }]}>Jam reminder</Text>
                      <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
                        {reminderTime}
                      </Text>
                    </Pressable>
                  </View>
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

              {isPickerVisible ? (
                <DateTimePicker
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  mode="date"
                  onChange={handleDeadlineChange}
                  themeVariant={scheme}
                  value={deadline}
                />
              ) : null}
            </View>
          </ScrollView>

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
                { backgroundColor: isValid ? colors.primary : colors.cardSecondary },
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
    paddingBottom: 8,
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
  dateButton: {
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 14,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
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
  reminderControls: {
    gap: 12,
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
    minHeight: 38,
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
