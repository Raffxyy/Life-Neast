import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { Journal, JournalMood, NewJournalInput } from '@/types/journal';
import { formatDate } from '@/utils/date';
import { getMoodEmoji, JOURNAL_QUICK_TAGS } from '@/utils/journal';
import { MoodPicker } from './mood-picker';

type JournalFormModalProps = {
  visible: boolean;
  editingJournal?: Journal | null;
  onClose: () => void;
  onSubmit: (journal: NewJournalInput) => void;
};

export function JournalFormModal({
  visible,
  editingJournal,
  onClose,
  onSubmit,
}: JournalFormModalProps) {
  const { colors, scheme } = useAppTheme();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<JournalMood>('good');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [date, setDate] = useState(new Date());
  const [isPickerVisible, setIsPickerVisible] = useState(false);

  const isEditing = Boolean(editingJournal);
  const isValid = title.trim().length > 0 && content.trim().length > 0;

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingJournal) {
      setTitle(editingJournal.title);
      setContent(editingJournal.content);
      setMood(editingJournal.mood);
      setSelectedTags(editingJournal.tags);
      setDate(new Date(editingJournal.date));
      return;
    }

    resetForm();
  }, [editingJournal, visible]);

  function resetForm() {
    setTitle('');
    setContent('');
    setMood('good');
    setSelectedTags([]);
    setDate(new Date());
    setIsPickerVisible(false);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleDateChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setIsPickerVisible(false);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    setDate(selectedDate);
  }

  function toggleTag(tag: string) {
    setSelectedTags((currentTags) =>
      currentTags.includes(tag)
        ? currentTags.filter((currentTag) => currentTag !== tag)
        : [...currentTags, tag]
    );
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit({
      title,
      content,
      mood,
      moodEmoji: getMoodEmoji(mood),
      tags: selectedTags,
      date: date.toISOString(),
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
            {isEditing ? 'Edit jurnal' : 'Tambah jurnal'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Simpan cerita singkat, mood, dan konteks harian.
          </Text>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Judul</Text>
              <TextInput
                onChangeText={setTitle}
                placeholder="Contoh: Hari yang produktif"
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
              <Text style={[styles.label, { color: colors.textSecondary }]}>Isi jurnal</Text>
              <TextInput
                multiline
                onChangeText={setContent}
                placeholder="Tulis cerita harian kamu..."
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
                value={content}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Mood</Text>
              <MoodPicker selectedMood={mood} onChange={setMood} />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tags</Text>
              <View style={styles.tags}>
                {JOURNAL_QUICK_TAGS.map((tag) => {
                  const isActive = selectedTags.includes(tag);

                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      key={tag}
                      onPress={() => toggleTag(tag)}
                      style={[
                        styles.tagButton,
                        {
                          backgroundColor: isActive ? colors.primary : colors.cardSecondary,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.tagText,
                          { color: isActive ? '#FFFFFF' : colors.textSecondary },
                        ]}>
                        {tag}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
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
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tanggal</Text>
              <Text style={[styles.dateValue, { color: colors.textPrimary }]}>
                {formatDate(date, { withYear: true })}
              </Text>
            </Pressable>

            {isPickerVisible ? (
              <DateTimePicker
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                mode="date"
                onChange={handleDateChange}
                themeVariant={scheme}
                value={date}
              />
            ) : null}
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
    minHeight: 108,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagButton: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  dateButton: {
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 14,
  },
  dateValue: {
    fontSize: 15,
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
