import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { useNotificationSettingsStore } from '@/store/notificationSettingsStore';
import { useAppTheme } from '@/store/themeStore';
import { NewTaskInput, Task, TaskPriority } from '@/types/task';
import { formatDate, formatTime } from '@/utils/date';
import { combineDateAndTime, formatTaskDeadline } from '@/utils/taskDate';

type TaskFormModalProps = {
  visible: boolean;
  editingTask?: Task | null;
  onClose: () => void;
  onSubmit: (task: NewTaskInput) => void;
};

const priorityOptions: { label: string; value: TaskPriority }[] = [
  { label: 'Tinggi', value: 'high' },
  { label: 'Sedang', value: 'medium' },
  { label: 'Rendah', value: 'low' },
];

const reminderOptions = [
  { label: '5 menit', value: 5 },
  { label: '15 menit', value: 15 },
  { label: '30 menit', value: 30 },
  { label: '1 jam', value: 60 },
];

function getDefaultDate() {
  const date = new Date();
  date.setHours(date.getHours() + 2, 0, 0, 0);
  return date;
}

export function TaskFormModal({ visible, editingTask, onClose, onSubmit }: TaskFormModalProps) {
  const { colors, scheme } = useAppTheme();
  const notificationSettings = useNotificationSettingsStore((state) => state.settings);
  const defaultReminderEnabled = notificationSettings.masterEnabled;
  const defaultReminderMinutesBefore = notificationSettings.defaultTaskReminderMinutes;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState('Personal');
  const [date, setDate] = useState(getDefaultDate);
  const [time, setTime] = useState(getDefaultDate);
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(15);

  const dueAtDate = combineDateAndTime(date, time);
  const isValid = title.trim().length > 0 && !Number.isNaN(dueAtDate.getTime());
  const isEditing = Boolean(editingTask);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingTask) {
      const dueDate = new Date(editingTask.dueAt);
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? '');
      setPriority(editingTask.priority);
      setCategory(editingTask.category);
      setDate(dueDate);
      setTime(dueDate);
      setReminderEnabled(editingTask.reminderEnabled ?? true);
      setReminderMinutesBefore(editingTask.reminderMinutesBefore ?? 15);
      return;
    }

    const defaultDate = getDefaultDate();
    setTitle('');
    setDescription('');
    setPriority('medium');
    setCategory('Personal');
    setDate(defaultDate);
    setTime(defaultDate);
    setReminderEnabled(defaultReminderEnabled);
    setReminderMinutesBefore(defaultReminderMinutesBefore);
    setPickerMode(null);
  }, [defaultReminderEnabled, defaultReminderMinutesBefore, editingTask, visible]);

  function resetForm() {
    const defaultDate = getDefaultDate();
    setTitle('');
    setDescription('');
    setPriority('medium');
    setCategory('Personal');
    setDate(defaultDate);
    setTime(defaultDate);
    setReminderEnabled(defaultReminderEnabled);
    setReminderMinutesBefore(defaultReminderMinutesBefore);
    setPickerMode(null);
  }

  function handlePickerChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setPickerMode(null);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    if (pickerMode === 'date') {
      setDate(selectedDate);
    }

    if (pickerMode === 'time') {
      setTime(selectedDate);
    }
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit({
      title,
      description,
      priority,
      category,
      dueAt: dueAtDate.toISOString(),
      reminderEnabled,
      reminderMinutesBefore,
    });
    resetForm();
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  return (
    <Modal animationType="slide" onRequestClose={handleClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isEditing ? 'Edit tugas' : 'Tambah tugas'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Atur judul, prioritas, kategori, dan deadline.
          </Text>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Judul</Text>
              <TextInput
                onChangeText={setTitle}
                placeholder="Contoh: Review materi presentasi"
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

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Prioritas</Text>
              <View style={styles.priorityRow}>
                {priorityOptions.map((option) => {
                  const isActive = priority === option.value;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setPriority(option.value)}
                      style={[
                        styles.priorityChip,
                        {
                          backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.priorityLabel,
                          { color: isActive ? '#FFFFFF' : colors.textSecondary },
                        ]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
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

            <View style={styles.twoColumn}>
              <Pressable
                onPress={() => setPickerMode('date')}
                style={[
                  styles.pickerButton,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Tanggal</Text>
                <Text style={[styles.pickerValue, { color: colors.textPrimary }]}>
                  {formatDate(date, { short: true, withYear: true })}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPickerMode('time')}
                style={[
                  styles.pickerButton,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Jam</Text>
                <Text style={[styles.pickerValue, { color: colors.textPrimary }]}>
                  {formatTime(time)}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.deadlinePreview, { color: colors.textSecondary }]}>
              Deadline: {formatTaskDeadline(dueAtDate.toISOString())}
            </Text>

            <View style={[styles.reminderBox, { backgroundColor: colors.cardSecondary }]}>
              <View style={styles.reminderHeader}>
                <View style={styles.reminderCopy}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Reminder</Text>
                  <Text style={[styles.reminderText, { color: colors.textPrimary }]}>
                    Ingatkan sebelum deadline tugas.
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
                <View style={styles.reminderOptions}>
                  {reminderOptions.map((option) => {
                    const isActive = reminderMinutesBefore === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => setReminderMinutesBefore(option.value)}
                        style={[
                          styles.reminderChip,
                          {
                            backgroundColor: isActive ? colors.primary : colors.card,
                            borderColor: isActive ? colors.primary : colors.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.reminderChipText,
                            { color: isActive ? '#FFFFFF' : colors.textSecondary },
                          ]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {pickerMode ? (
              <DateTimePicker
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                mode={pickerMode}
                onChange={handlePickerChange}
                themeVariant={scheme}
                value={pickerMode === 'date' ? date : time}
              />
            ) : null}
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
    maxHeight: '92%',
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
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  priorityLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 10,
  },
  pickerButton: {
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    minHeight: 64,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  pickerValue: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  deadlinePreview: {
    fontSize: 13,
    fontWeight: '700',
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
  reminderOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reminderChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  reminderChipText: {
    fontSize: 12,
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
