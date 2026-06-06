import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { JournalMood } from '@/types/journal';
import { JOURNAL_MOODS } from '@/utils/journal';

export type MoodValue = JournalMood;

type MoodPickerProps = {
  selectedMood: MoodValue;
  onChange: (mood: MoodValue) => void;
};

export function MoodPicker({ selectedMood, onChange }: MoodPickerProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      {JOURNAL_MOODS.map((mood) => {
        const isActive = selectedMood === mood.value;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            key={mood.value}
            onPress={() => onChange(mood.value)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: isActive ? colors.primary : colors.card,
                borderColor: isActive ? colors.primary : colors.border,
                opacity: pressed ? 0.82 : 1,
              },
            ]}>
            <Text style={styles.emoji}>{mood.emoji}</Text>
            <Text style={[styles.label, { color: isActive ? '#FFFFFF' : colors.textSecondary }]}>
              {mood.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexBasis: '18%',
    flexGrow: 1,
    gap: 5,
    minHeight: 74,
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  emoji: {
    fontSize: 22,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
