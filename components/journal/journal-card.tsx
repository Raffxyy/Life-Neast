import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { JournalTag } from './journal-tag';

type JournalCardProps = {
  title: string;
  date: string;
  mood: string;
  summary: string;
  tags: string[];
  onDelete?: () => void;
  onPress?: () => void;
};

export function JournalCard({
  title,
  date,
  mood,
  summary,
  tags,
  onDelete,
  onPress,
}: JournalCardProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.86 : 1,
        },
      ]}>
      <View style={styles.header}>
        <View style={[styles.moodWrap, { backgroundColor: colors.cardSecondary }]}>
          <Text style={styles.mood}>{mood}</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Catatan hari ini</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        </View>
        {onDelete ? (
          <Pressable
            accessibilityLabel="Hapus jurnal"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.cardSecondary,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <MaterialIcons name="delete-outline" size={20} color={colors.danger} />
          </Pressable>
        ) : (
          <MaterialIcons name="edit-note" size={24} color={colors.primary} />
        )}
      </View>
      <Text style={[styles.date, { color: colors.textSecondary }]}>{date}</Text>
      <Text numberOfLines={3} style={[styles.summary, { color: colors.textSecondary }]}>
        {summary}
      </Text>
      <View style={styles.tags}>
        {tags.map((tag) => (
          <JournalTag key={tag} label={tag} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  moodWrap: {
    alignItems: 'center',
    borderRadius: 16,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  mood: {
    fontSize: 24,
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 23,
  },
  date: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
  summary: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 21,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
});
