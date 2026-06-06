import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { CategoryBadge } from './category-badge';
import { TransactionType } from '@/types/finance';

type TransactionCardProps = {
  title: string;
  category: string;
  date: string;
  amount: string;
  type: TransactionType;
  onDelete: () => void;
  onEdit: () => void;
};

export function TransactionCard({
  title,
  category,
  date,
  amount,
  type,
  onDelete,
  onEdit,
}: TransactionCardProps) {
  const { colors } = useAppTheme();
  const accentColor = type === 'income' ? colors.success : colors.danger;
  const icon = type === 'income' ? 'arrow-downward' : 'arrow-upward';
  const prefix = type === 'income' ? '+' : '-';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onEdit}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
        <MaterialIcons name={icon} size={18} color={accentColor} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <View style={styles.metaRow}>
          <CategoryBadge label={category} />
          <Text style={[styles.date, { color: colors.textSecondary }]}>{date}</Text>
        </View>
      </View>
      <View style={styles.trailing}>
        <Text style={[styles.amount, { color: accentColor }]}>
          {prefix}
          {amount}
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityLabel="Edit transaksi"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onEdit();
            }}
            style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
            <MaterialIcons name="edit" size={16} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityLabel="Hapus transaksi"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            style={[styles.iconButton, { backgroundColor: colors.cardSecondary }]}>
            <MaterialIcons name="delete-outline" size={17} color={colors.danger} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 14,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  content: {
    flex: 1,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 20,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  date: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  amount: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  trailing: {
    alignItems: 'flex-end',
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
});
