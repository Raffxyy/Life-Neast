import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { Budget, NewBudgetInput } from '@/types/budget';
import { formatBudgetPeriod, getCurrentBudgetPeriod } from '@/utils/budget';

type BudgetFormModalProps = {
  visible: boolean;
  editingBudget?: Budget | null;
  defaultMonth: number;
  defaultYear: number;
  onClose: () => void;
  onSubmit: (budget: NewBudgetInput) => void;
};

function parseAmount(value: string) {
  return Number(value.replace(/[^\d]/g, ''));
}

export function BudgetFormModal({
  defaultMonth,
  defaultYear,
  editingBudget,
  onClose,
  onSubmit,
  visible,
}: BudgetFormModalProps) {
  const { colors } = useAppTheme();
  const [category, setCategory] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [periodMonth, setPeriodMonth] = useState(String(defaultMonth));
  const [periodYear, setPeriodYear] = useState(String(defaultYear));
  const [isActive, setIsActive] = useState(true);
  const parsedLimit = parseAmount(limitAmount);
  const parsedMonth = Number(periodMonth);
  const parsedYear = Number(periodYear);
  const isValid =
    category.trim().length > 0 &&
    parsedLimit > 0 &&
    parsedMonth >= 1 &&
    parsedMonth <= 12 &&
    parsedYear >= 2000 &&
    parsedYear <= 2100;
  const isEditing = Boolean(editingBudget);

  const resetForm = useCallback(() => {
    const period = getCurrentBudgetPeriod();
    setCategory('');
    setLimitAmount('');
    setPeriodMonth(String(defaultMonth || period.month));
    setPeriodYear(String(defaultYear || period.year));
    setIsActive(true);
  }, [defaultMonth, defaultYear]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingBudget) {
      setCategory(editingBudget.category);
      setLimitAmount(String(editingBudget.limitAmount));
      setPeriodMonth(String(editingBudget.periodMonth));
      setPeriodYear(String(editingBudget.periodYear));
      setIsActive(editingBudget.isActive);
      return;
    }

    resetForm();
  }, [editingBudget, resetForm, visible]);

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit({
      category: category.trim(),
      limitAmount: parsedLimit,
      periodMonth: parsedMonth,
      periodYear: parsedYear,
      isActive,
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
            {isEditing ? 'Edit budget' : 'Tambah budget'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Atur batas pengeluaran kategori untuk {formatBudgetPeriod(parsedMonth || defaultMonth, parsedYear || defaultYear)}.
          </Text>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori</Text>
              <TextInput
                onChangeText={setCategory}
                placeholder="Makanan"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={category}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Limit budget</Text>
              <TextInput
                keyboardType="numeric"
                onChangeText={setLimitAmount}
                placeholder="300000"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={limitAmount}
              />
            </View>

            <View style={styles.twoColumn}>
              <View style={[styles.field, styles.columnField]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Bulan</Text>
                <TextInput
                  keyboardType="numeric"
                  onChangeText={setPeriodMonth}
                  placeholder="5"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={periodMonth}
                />
              </View>
              <View style={[styles.field, styles.columnField]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Tahun</Text>
                <TextInput
                  keyboardType="numeric"
                  onChangeText={setPeriodYear}
                  placeholder="2026"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={periodYear}
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>Budget aktif</Text>
                <Text style={[styles.switchDescription, { color: colors.textSecondary }]}>
                  Nonaktifkan jika tidak ingin budget dihitung.
                </Text>
              </View>
              <Switch
                onValueChange={setIsActive}
                thumbColor="#FFFFFF"
                trackColor={{ false: colors.border, true: colors.primary }}
                value={isActive}
              />
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable onPress={handleClose} style={[styles.secondaryButton, { borderColor: colors.border }]}>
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
  twoColumn: {
    flexDirection: 'row',
    gap: 10,
  },
  columnField: {
    flex: 1,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    justifyContent: 'space-between',
  },
  switchText: {
    flex: 1,
    gap: 4,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  switchDescription: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 18,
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
