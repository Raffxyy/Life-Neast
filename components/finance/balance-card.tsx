import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';

type BalanceCardProps = {
  amount: string;
  changeText: string;
};

export function BalanceCard({ amount, changeText }: BalanceCardProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="account-balance-wallet" size={22} color={colors.primary} />
        </View>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Total saldo bersih</Text>
      </View>
      <Text style={[styles.amount, { color: colors.textPrimary }]}>{amount}</Text>
      <View style={[styles.changePill, { backgroundColor: colors.cardSecondary }]}>
        <MaterialIcons name="trending-up" size={15} color={colors.success} />
        <Text style={[styles.changeText, { color: colors.success }]}>{changeText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 16,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
  },
  amount: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 39,
  },
  changePill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  changeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
