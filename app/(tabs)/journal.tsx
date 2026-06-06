import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { JournalCard } from '@/components/journal/journal-card';
import { JournalEntryCard } from '@/components/journal/journal-entry-card';
import { JournalFormModal } from '@/components/journal/journal-form-modal';
import { JournalTag } from '@/components/journal/journal-tag';
import { MoodPicker, MoodValue } from '@/components/journal/mood-picker';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { useJournalStore } from '@/store/journalStore';
import { useAppTheme } from '@/store/themeStore';
import { Journal, NewJournalInput } from '@/types/journal';
import { confirmDelete } from '@/utils/alerts';
import {
  formatJournalDate,
  formatJournalShortDate,
  getTodayJournal,
  isSameJournalDay,
  JOURNAL_QUICK_TAGS,
  sortJournals,
} from '@/utils/journal';

export default function JournalScreen() {
  const { colors } = useAppTheme();
  const journals = useJournalStore((state) => state.journals);
  const addJournal = useJournalStore((state) => state.addJournal);
  const updateJournal = useJournalStore((state) => state.updateJournal);
  const deleteJournal = useJournalStore((state) => state.deleteJournal);

  const [selectedMood, setSelectedMood] = useState<MoodValue>('good');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingJournal, setEditingJournal] = useState<Journal | null>(null);

  const sortedJournals = useMemo(() => sortJournals(journals), [journals]);
  const todayJournal = useMemo(() => getTodayJournal(journals), [journals]);
  const historyJournals = useMemo(
    () => sortedJournals.filter((journal) => !isSameJournalDay(journal.date)),
    [sortedJournals]
  );

  function handleAddJournal() {
    setEditingJournal(null);
    setIsModalVisible(true);
  }

  function handleEditJournal(journal: Journal) {
    setEditingJournal(journal);
    setIsModalVisible(true);
  }

  function handleCloseModal() {
    setEditingJournal(null);
    setIsModalVisible(false);
  }

  function handleSubmitJournal(journal: NewJournalInput) {
    if (editingJournal) {
      updateJournal(editingJournal.id, journal);
    } else {
      addJournal(journal);
    }

    handleCloseModal();
  }

  function handleDeleteJournal(journal: Journal) {
    confirmDelete({
      title: 'Hapus jurnal?',
      message: 'Jurnal ini akan dihapus dari daftar.',
      onConfirm: () => {
        deleteJournal(journal.id);

        if (editingJournal?.id === journal.id) {
          handleCloseModal();
        }
      },
    });
  }

  return (
    <>
      <Screen
        contentBottomPadding={128}
        floatingAction={
          <FloatingAddButton accessibilityLabel="Tambah jurnal" onPress={handleAddJournal} />
        }>
        <View style={styles.screenBody}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Jurnal Harian</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Catat mood dan cerita harian kamu
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.question, { color: colors.textPrimary }]}>
              Bagaimana mood kamu hari ini?
            </Text>
            <MoodPicker selectedMood={selectedMood} onChange={setSelectedMood} />
          </View>

          {todayJournal ? (
            <JournalCard
              date={formatJournalDate(todayJournal.date, { withYear: true })}
              mood={todayJournal.moodEmoji}
              onDelete={() => handleDeleteJournal(todayJournal)}
              onPress={() => handleEditJournal(todayJournal)}
              summary={todayJournal.content}
              tags={todayJournal.tags}
              title={todayJournal.title}
            />
          ) : (
            <EmptyState
              description="Tulis cerita pertamamu hari ini"
              icon="edit-note"
              title="Belum ada jurnal"
            />
          )}

          <View style={styles.section}>
            <SectionHeader title="Tags" />
            <View style={styles.tags}>
              {JOURNAL_QUICK_TAGS.map((tag) => (
                <JournalTag active={todayJournal?.tags.includes(tag)} key={tag} label={tag} />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader title="Riwayat jurnal" />
            <View style={styles.entryList}>
              {historyJournals.length > 0 ? (
                historyJournals.map((entry) => (
                  <JournalEntryCard
                    date={formatJournalShortDate(entry.date)}
                    key={entry.id}
                    mood={entry.moodEmoji}
                    onDelete={() => handleDeleteJournal(entry)}
                    onPress={() => handleEditJournal(entry)}
                    preview={entry.content}
                    tags={entry.tags}
                    title={entry.title}
                  />
                ))
              ) : (
                <EmptyState
                  description="Tulis cerita pertamamu hari ini"
                  icon="edit-note"
                  title="Belum ada jurnal"
                />
              )}
            </View>
          </View>
        </View>
      </Screen>

      <JournalFormModal
        editingJournal={editingJournal}
        onClose={handleCloseModal}
        onSubmit={handleSubmitJournal}
        visible={isModalVisible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screenBody: {
    flex: 1,
    gap: 20,
    minHeight: 640,
  },
  header: {
    gap: 8,
    marginBottom: 4,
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
    lineHeight: 20,
  },
  section: {
    gap: 12,
  },
  question: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  entryList: {
    gap: 12,
  },
});
