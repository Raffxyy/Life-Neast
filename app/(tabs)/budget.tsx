import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { BudgetCard } from '@/components/budget/budget-card';
import { BudgetFormModal } from '@/components/budget/budget-form-modal';
import { SummaryCard } from '@/components/cards/summary-card';
import { SectionHeader } from '@/components/layout/section-header';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { useBudgetStore } from '@/store/budgetStore';
import { useFinanceStore } from '@/store/financeStore';
import { useAppTheme } from '@/store/themeStore';
import { Budget, NewBudgetInput } from '@/types/budget';
import { confirmDelete } from '@/utils/alerts';
import {
  formatBudgetPeriod,
  getBudgetSummary,
  getCurrentBudgetPeriod,
  shiftBudgetPeriod,
} from '@/utils/budget';
import { formatCompactCurrency } from '@/utils/finance';

export default function BudgetScreen() {
  const { colors } = useAppTheme();
  const budgets = useBudgetStore((state) => state.budgets);
  const addBudget = useBudgetStore((state) => state.addBudget);
  const updateBudget = useBudgetStore((state) => state.updateBudget);
  const deleteBudget = useBudgetStore((state) => state.deleteBudget);
  const syncError = useBudgetStore((state) => state.syncError);
  const transactions = useFinanceStore((state) => state.transactions);
  const currentPeriod = useMemo(() => getCurrentBudgetPeriod(), []);
  const [periodMonth, setPeriodMonth] = useState(currentPeriod.month);
  const [periodYear, setPeriodYear] = useState(currentPeriod.year);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const summary = useMemo(
    () => getBudgetSummary(budgets, periodMonth, periodYear, transactions),
    [budgets, periodMonth, periodYear, transactions]
  );
  const sortedItems = useMemo(
    () =>
      [...summary.items].sort((left, right) => {
        const statusScore = { over: 3, warning: 2, safe: 1 };
        const statusDiff = statusScore[right.status] - statusScore[left.status];

        if (statusDiff !== 0) {
          return statusDiff;
        }

        return right.percentage - left.percentage;
      }),
    [summary.items]
  );

  function shiftPeriod(offset: number) {
    const nextPeriod = shiftBudgetPeriod(periodMonth, periodYear, offset);
    setPeriodMonth(nextPeriod.month);
    setPeriodYear(nextPeriod.year);
  }

  function isDuplicateBudget(input: NewBudgetInput, editingId?: string) {
    return budgets.some(
      (budget) =>
        budget.id !== editingId &&
        budget.periodMonth === input.periodMonth &&
        budget.periodYear === input.periodYear &&
        budget.category.trim().toLowerCase() === input.category.trim().toLowerCase()
    );
  }

  function handleAddBudget(input: NewBudgetInput) {
    if (isDuplicateBudget(input)) {
      Alert.alert('Budget sudah ada', 'Kategori ini sudah punya budget untuk bulan dan tahun tersebut.');
      return;
    }

    addBudget(input);
    setIsAddModalVisible(false);
  }

  function handleUpdateBudget(input: NewBudgetInput) {
    if (!editingBudget) {
      return;
    }

    if (isDuplicateBudget(input, editingBudget.id)) {
      Alert.alert('Budget sudah ada', 'Kategori ini sudah punya budget untuk bulan dan tahun tersebut.');
      return;
    }

    updateBudget(editingBudget.id, input);
    setEditingBudget(null);
  }

  function handleDeleteBudget(budget: Budget) {
    confirmDelete({
      title: 'Hapus budget?',
      message: 'Budget kategori ini akan dihapus dari daftar.',
      onConfirm: () => deleteBudget(budget.id),
    });
  }

  return (
    <Screen
      contentBottomPadding={128}
      floatingAction={
        <FloatingAddButton
          accessibilityLabel="Tambah budget"
          onPress={() => setIsAddModalVisible(true)}
        />
      }>
      <View style={styles.screenBody}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialIcons name="arrow-back" size={18} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Budget</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Atur batas pengeluaran bulanan kamu
            </Text>
          </View>
        </View>

        <View style={[styles.periodCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable accessibilityRole="button" onPress={() => shiftPeriod(-1)} style={styles.periodButton}>
            <MaterialIcons name="chevron-left" size={24} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.periodText}>
            <Text style={[styles.periodLabel, { color: colors.textSecondary }]}>Periode</Text>
            <Text style={[styles.periodValue, { color: colors.textPrimary }]}>
              {formatBudgetPeriod(periodMonth, periodYear)}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => shiftPeriod(1)} style={styles.periodButton}>
            <MaterialIcons name="chevron-right" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.summaryGrid}>
          <SummaryCard
            accent="primary"
            detail={`${summary.items.length} kategori`}
            icon="account-balance-wallet"
            title="Total budget"
            value={formatCompactCurrency(summary.totalBudget)}
          />
          <SummaryCard
            accent="danger"
            detail="expense terhitung"
            icon="trending-down"
            title="Terpakai"
            value={formatCompactCurrency(summary.totalUsed)}
          />
          <SummaryCard
            accent={summary.remainingBudget >= 0 ? 'success' : 'danger'}
            detail={summary.remainingBudget >= 0 ? 'masih tersedia' : 'melewati limit'}
            icon="savings"
            title="Sisa budget"
            value={formatCompactCurrency(summary.remainingBudget)}
          />
          <SummaryCard
            accent={summary.overBudgetCount > 0 ? 'danger' : 'success'}
            detail="kategori lewat limit"
            icon="warning"
            title="Over budget"
            value={String(summary.overBudgetCount)}
          />
        </View>

        {syncError ? (
          <View style={[styles.errorCard, { backgroundColor: colors.card, borderColor: colors.danger }]}>
            <MaterialIcons name="error-outline" size={18} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>{syncError}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Budget kategori" />
          <View style={styles.list}>
            {sortedItems.length > 0 ? (
              sortedItems.map((item) => (
                <BudgetCard
                  item={item}
                  key={item.budget.id}
                  onDelete={() => handleDeleteBudget(item.budget)}
                  onEdit={() => setEditingBudget(item.budget)}
                />
              ))
            ) : (
              <EmptyState
                description="Buat budget pertama untuk mengontrol pengeluaran bulan ini"
                icon="account-balance-wallet"
                title="Belum ada budget"
              />
            )}
          </View>
        </View>
      </View>

      <BudgetFormModal
        defaultMonth={periodMonth}
        defaultYear={periodYear}
        onClose={() => setIsAddModalVisible(false)}
        onSubmit={handleAddBudget}
        visible={isAddModalVisible}
      />
      <BudgetFormModal
        defaultMonth={periodMonth}
        defaultYear={periodYear}
        editingBudget={editingBudget}
        onClose={() => setEditingBudget(null)}
        onSubmit={handleUpdateBudget}
        visible={Boolean(editingBudget)}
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
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  headerText: {
    flex: 1,
    gap: 8,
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
  periodCard: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  periodButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  periodText: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  periodLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  periodValue: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  errorCard: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 18,
  },
  section: {
    gap: 12,
  },
  list: {
    gap: 12,
  },
});
