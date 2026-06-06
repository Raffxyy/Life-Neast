import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { BudgetUsage } from '@/types/budget';
import { formatCurrency } from '@/utils/finance';

type BudgetCardProps = {
  item: BudgetUsage;
  onDelete: () => void;
  onEdit: () => void;
};

function getStatusLabel(status: BudgetUsage['status']) {
  if (status === 'over') {
    return 'Lewat budget';
  }

  if (status === 'warning') {
    return 'Hampir habis';
  }

  return 'Aman';
}

export function BudgetCard({ item, onDelete, onEdit }: BudgetCardProps) {
  const { colors } = useAppTheme();
  const statusColor =
    item.status === 'over' ? colors.danger : item.status === 'warning' ? colors.warning : colors.success;
  const progress = Math.min(item.percentage, 100);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onEdit}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.82 : 1,
        },
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="account-balance-wallet" size={19} color={statusColor} />
        </View>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{item.budget.category}</Text>
          <Text style={[styles.detail, { color: colors.textSecondary }]}>
            {formatCurrency(item.usedAmount)} / {formatCurrency(item.budget.limitAmount)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.cardSecondary, borderColor: statusColor }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>{getStatusLabel(item.status)}</Text>
        </View>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: colors.cardSecondary }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: statusColor,
              width: `${progress}%`,
            },
          ]}
        />
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          {item.percentage}% terpakai
        </Text>
        <Text style={[styles.footerText, { color: item.remainingAmount >= 0 ? colors.success : colors.danger }]}>
          Sisa {formatCurrency(item.remainingAmount)}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onEdit} style={styles.actionButton}>
          <MaterialIcons name="edit" size={17} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onDelete} style={styles.actionButton}>
          <MaterialIcons name="delete-outline" size={17} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.danger }]}>Hapus</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 15,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  titleWrap: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  detail: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0,
  },
  progressTrack: {
    borderRadius: 999,
    height: 10,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
    minWidth: 4,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    paddingVertical: 2,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
