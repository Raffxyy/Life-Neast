import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { BalanceCard } from '@/components/finance/balance-card';
import { FinanceSummaryCard } from '@/components/finance/finance-summary-card';
import { TransactionCard } from '@/components/finance/transaction-card';
import { TransactionFormModal } from '@/components/finance/transaction-form-modal';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { useBudgetStore } from '@/store/budgetStore';
import { useFinanceStore } from '@/store/financeStore';
import { useAppTheme } from '@/store/themeStore';
import { NewTransactionInput, Transaction } from '@/types/finance';
import { confirmDelete } from '@/utils/alerts';
import { getBudgetSummary, getCurrentBudgetPeriod } from '@/utils/budget';
import { formatCompactCurrency, formatCurrency, formatTransactionDate } from '@/utils/finance';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemo, useState } from 'react';

function sortTransactions(transactions: Transaction[]) {
  return [...transactions].sort((a, b) => {
    const aTime = new Date(a.date || a.createdAt).getTime();
    const bTime = new Date(b.date || b.createdAt).getTime();

    if (aTime !== bTime) {
      return bTime - aTime;
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export default function FinanceScreen() {
  const { colors } = useAppTheme();
  const transactions = useFinanceStore((state) => state.transactions);
  const budgets = useBudgetStore((state) => state.budgets);
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const updateTransaction = useFinanceStore((state) => state.updateTransaction);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const sortedTransactions = useMemo(() => sortTransactions(transactions), [transactions]);
  const totalIncome = useMemo(
    () =>
      transactions
        .filter((transaction) => transaction.type === 'income')
        .reduce((total, transaction) => total + transaction.amount, 0),
    [transactions]
  );
  const totalExpense = useMemo(
    () =>
      transactions
        .filter((transaction) => transaction.type === 'expense')
        .reduce((total, transaction) => total + transaction.amount, 0),
    [transactions]
  );
  const balance = totalIncome - totalExpense;
  const currentPeriod = useMemo(() => getCurrentBudgetPeriod(), []);
  const budgetSummary = useMemo(
    () => getBudgetSummary(budgets, currentPeriod.month, currentPeriod.year, transactions),
    [budgets, currentPeriod.month, currentPeriod.year, transactions]
  );
  const priorityBudgets = useMemo(
    () =>
      [...budgetSummary.items]
        .sort((left, right) => {
          const statusScore = { over: 3, warning: 2, safe: 1 };
          const statusDiff = statusScore[right.status] - statusScore[left.status];
          return statusDiff !== 0 ? statusDiff : right.percentage - left.percentage;
        })
        .slice(0, 3),
    [budgetSummary.items]
  );

  const summaries = [
    {
      title: 'Pemasukan',
      value: formatCompactCurrency(totalIncome),
      detail: 'bulan ini',
      icon: 'trending-up' as const,
      accent: 'success' as const,
    },
    {
      title: 'Pengeluaran',
      value: formatCompactCurrency(totalExpense),
      detail: 'bulan ini',
      icon: 'trending-down' as const,
      accent: 'danger' as const,
    },
    {
      title: 'Sisa budget',
      value: formatCompactCurrency(balance),
      detail: balance >= 0 ? 'aman' : 'defisit',
      icon: 'savings' as const,
      accent: 'primary' as const,
    },
  ];

  function handleAddTransaction() {
    setIsAddModalVisible(true);
  }

  function handleSubmitTransaction(transaction: NewTransactionInput) {
    addTransaction(transaction);
    setIsAddModalVisible(false);
  }

  function handleUpdateTransaction(transaction: NewTransactionInput) {
    if (!editingTransaction) {
      return;
    }

    updateTransaction(editingTransaction.id, transaction);
    setEditingTransaction(null);
  }

  function handleDeleteTransaction(transaction: Transaction) {
    confirmDelete({
      title: 'Hapus transaksi?',
      message: 'Transaksi ini akan dihapus dari daftar.',
      onConfirm: () => deleteTransaction(transaction.id),
    });
  }

  return (
    <Screen
      contentBottomPadding={128}
      floatingAction={
        <FloatingAddButton accessibilityLabel="Tambah transaksi" onPress={handleAddTransaction} />
      }>
      <View style={styles.screenBody}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Keuangan</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Pantau pemasukan dan pengeluaran kamu
          </Text>
        </View>

        <BalanceCard
          amount={formatCurrency(balance)}
          changeText={`${transactions.length} transaksi tercatat`}
        />

        <View style={styles.summaryGrid}>
          {summaries.map((item) => (
            <FinanceSummaryCard key={item.title} {...item} />
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader
            actionLabel="Lihat semua"
            onActionPress={() => router.push('/(tabs)/budget' as never)}
            title="Budget Bulan Ini"
          />
          <View style={[styles.budgetCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.budgetHeader}>
              <View style={[styles.budgetIcon, { backgroundColor: colors.cardSecondary }]}>
                <MaterialIcons name="account-balance-wallet" size={20} color={colors.primary} />
              </View>
              <View style={styles.budgetHeaderText}>
                <Text style={[styles.budgetTitle, { color: colors.textPrimary }]}>
                  {formatCompactCurrency(budgetSummary.totalUsed)} / {formatCompactCurrency(budgetSummary.totalBudget)}
                </Text>
                <Text style={[styles.budgetSubtitle, { color: colors.textSecondary }]}>
                  {budgetSummary.overBudgetCount > 0
                    ? `${budgetSummary.overBudgetCount} kategori lewat budget`
                    : 'Pengeluaran masih terkendali'}
                </Text>
              </View>
            </View>
            {priorityBudgets.length > 0 ? (
              <View style={styles.budgetList}>
                {priorityBudgets.map((item) => (
                  <View key={item.budget.id} style={styles.budgetMiniRow}>
                    <Text style={[styles.budgetMiniTitle, { color: colors.textPrimary }]}>
                      {item.budget.category}
                    </Text>
                    <Text
                      style={[
                        styles.budgetMiniValue,
                        {
                          color:
                            item.status === 'over'
                              ? colors.danger
                              : item.status === 'warning'
                                ? colors.warning
                                : colors.success,
                        },
                      ]}>
                      {item.percentage}%
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/budget' as never)}
                style={[styles.budgetCta, { backgroundColor: colors.cardSecondary }]}>
                <Text style={[styles.budgetSubtitle, { color: colors.textSecondary }]}>
                  Belum ada budget. Buat batas pengeluaran bulanan.
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Transaksi terbaru" />
          <View style={styles.transactionList}>
            {sortedTransactions.length > 0 ? (
              sortedTransactions.map((transaction) => (
                <TransactionCard
                  amount={formatCurrency(transaction.amount)}
                  category={transaction.category}
                  date={formatTransactionDate(transaction.date)}
                  key={transaction.id}
                  onDelete={() => handleDeleteTransaction(transaction)}
                  onEdit={() => setEditingTransaction(transaction)}
                  title={transaction.title}
                  type={transaction.type}
                />
              ))
            ) : (
              <EmptyState
                description="Catat pemasukan atau pengeluaran pertama kamu"
                icon="receipt-long"
                title="Belum ada transaksi"
              />
            )}
          </View>
        </View>
      </View>
      <TransactionFormModal
        onClose={() => setIsAddModalVisible(false)}
        onSubmit={handleSubmitTransaction}
        visible={isAddModalVisible}
      />
      <TransactionFormModal
        editingTransaction={editingTransaction}
        onClose={() => setEditingTransaction(null)}
        onSubmit={handleUpdateTransaction}
        visible={Boolean(editingTransaction)}
      />
    </Screen>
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
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  section: {
    gap: 12,
  },
  transactionList: {
    gap: 12,
  },
  budgetCard: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 14,
  },
  budgetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  budgetIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  budgetHeaderText: {
    flex: 1,
    gap: 4,
  },
  budgetTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  budgetSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 18,
  },
  budgetList: {
    gap: 8,
  },
  budgetMiniRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  budgetMiniTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
  },
  budgetMiniValue: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
  },
  budgetCta: {
    borderRadius: 14,
    padding: 12,
  },
});
