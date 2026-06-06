import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { JournalTag } from './journal-tag';

type JournalEntryCardProps = {
  date: string;
  mood: string;
  title: string;
  preview: string;
  tags: string[];
  onDelete?: () => void;
  onPress?: () => void;
};

export function JournalEntryCard({
  date,
  mood,
  title,
  preview,
  tags,
  onDelete,
  onPress,
}: JournalEntryCardProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.86 : 1,
        },
      ]}>
      <View style={[styles.moodWrap, { backgroundColor: colors.cardSecondary }]}>
        <Text style={styles.mood}>{mood}</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.date, { color: colors.textSecondary }]}>{date}</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        </View>
        <Text numberOfLines={2} style={[styles.preview, { color: colors.textSecondary }]}>
          {preview}
        </Text>
        <View style={styles.tags}>
          {tags.map((tag) => (
            <JournalTag key={tag} label={tag} />
          ))}
        </View>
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
          <MaterialIcons name="delete-outline" size={18} color={colors.danger} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'flex-start',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 15,
  },
  moodWrap: {
    alignItems: 'center',
    borderRadius: 14,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  mood: {
    fontSize: 21,
  },
  content: {
    flex: 1,
    gap: 9,
  },
  header: {
    gap: 3,
  },
  date: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 20,
  },
  preview: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 13,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
});
