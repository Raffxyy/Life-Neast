import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { Goal } from '@/types/goal';
import { formatCurrency } from '@/utils/finance';

type GoalProgressModalProps = {
  goal: Goal | null;
  onClose: () => void;
  onSubmit: (amount: number) => void;
};

function parseAmount(value: string) {
  const numericText = value.replace(/[^\d]/g, '');
  return Number(numericText);
}

export function GoalProgressModal({ goal, onClose, onSubmit }: GoalProgressModalProps) {
  const { colors } = useAppTheme();
  const [amount, setAmount] = useState('');
  const parsedAmount = parseAmount(amount);
  const isValid = parsedAmount > 0;

  useEffect(() => {
    if (goal) {
      setAmount('');
    }
  }, [goal]);

  function handleClose() {
    setAmount('');
    onClose();
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit(parsedAmount);
    setAmount('');
  }

  return (
    <Modal animationType="slide" onRequestClose={handleClose} transparent visible={Boolean(goal)}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>Tambah Uang</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {goal?.title ?? 'Goal tabungan'}
          </Text>

          <View style={styles.summaryRow}>
            <View style={[styles.summaryBox, { backgroundColor: colors.cardSecondary }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Terkumpul</Text>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                {formatCurrency(goal?.currentValue ?? 0)}
              </Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: colors.cardSecondary }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Target</Text>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                {formatCurrency(goal?.targetValue ?? 0)}
              </Text>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tambah uang</Text>
            <TextInput
              keyboardType="numeric"
              onChangeText={setAmount}
              placeholder="250000"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.cardSecondary,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              value={amount}
            />
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={handleClose}
              style={[styles.secondaryButton, { borderColor: colors.border }]}>
              <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>Batal</Text>
            </Pressable>
            <Pressable
              disabled={!isValid}
              onPress={handleSubmit}
              style={[
                styles.primaryButton,
                { backgroundColor: isValid ? colors.primary : colors.cardSecondary },
              ]}>
              <Text style={styles.primaryText}>Tambah</Text>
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
    gap: 16,
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    borderRadius: 999,
    height: 4,
    marginBottom: 2,
    width: 44,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryBox: {
    borderRadius: 16,
    flex: 1,
    gap: 6,
    padding: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  field: {
    gap: 8,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    fontSize: 16,
    fontWeight: '800',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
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
