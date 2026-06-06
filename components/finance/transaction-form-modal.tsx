import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '@/store/themeStore';
import { NewTransactionInput, Transaction, TransactionType } from '@/types/finance';
import { formatDate } from '@/utils/date';

type TransactionFormModalProps = {
  visible: boolean;
  editingTransaction?: Transaction | null;
  onClose: () => void;
  onSubmit: (transaction: NewTransactionInput) => void;
};

const typeOptions: { label: string; value: TransactionType }[] = [
  { label: 'Income', value: 'income' },
  { label: 'Expense', value: 'expense' },
];

function parseAmount(value: string) {
  const numericText = value.replace(/[^\d]/g, '');
  return Number(numericText);
}

export function TransactionFormModal({
  visible,
  editingTransaction,
  onClose,
  onSubmit,
}: TransactionFormModalProps) {
  const { colors, scheme } = useAppTheme();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('Makanan');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [isPickerVisible, setIsPickerVisible] = useState(false);

  const parsedAmount = parseAmount(amount);
  const isValid = title.trim().length > 0 && parsedAmount > 0;
  const isEditing = Boolean(editingTransaction);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingTransaction) {
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setType(editingTransaction.type);
      setCategory(editingTransaction.category);
      setNote(editingTransaction.note ?? '');
      setDate(new Date(editingTransaction.date));
      return;
    }

    resetForm();
  }, [editingTransaction, visible]);

  function resetForm() {
    setTitle('');
    setAmount('');
    setType('expense');
    setCategory('Makanan');
    setNote('');
    setDate(new Date());
    setIsPickerVisible(false);
  }

  function handleDateChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setIsPickerVisible(false);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    setDate(selectedDate);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleSubmit() {
    if (!isValid) {
      return;
    }

    onSubmit({
      title,
      amount: parsedAmount,
      type,
      category,
      note,
      date: date.toISOString(),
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
            {isEditing ? 'Edit transaksi' : 'Tambah transaksi'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Catat pemasukan atau pengeluaran harian.
          </Text>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Judul</Text>
              <TextInput
                onChangeText={setTitle}
                placeholder="Contoh: Kopi pagi"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={title}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Nominal</Text>
              <TextInput
                keyboardType="numeric"
                onChangeText={setAmount}
                placeholder="45000"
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

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tipe</Text>
              <View style={styles.typeRow}>
                {typeOptions.map((option) => {
                  const isActive = type === option.value;
                  const activeColor = option.value === 'income' ? colors.success : colors.danger;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setType(option.value)}
                      style={[
                        styles.typeChip,
                        {
                          backgroundColor: isActive ? activeColor : colors.cardSecondary,
                          borderColor: isActive ? activeColor : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.typeLabel,
                          { color: isActive ? '#FFFFFF' : colors.textSecondary },
                        ]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.twoColumn}>
              <View style={[styles.field, styles.columnField]}>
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

              <Pressable
                onPress={() => setIsPickerVisible(true)}
                style={[
                  styles.dateButton,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Tanggal</Text>
                <Text style={[styles.dateValue, { color: colors.textPrimary }]}>
                  {formatDate(date, { short: true, withYear: true })}
                </Text>
              </Pressable>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Catatan</Text>
              <TextInput
                multiline
                onChangeText={setNote}
                placeholder="Opsional"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={note}
              />
            </View>

            {isPickerVisible ? (
              <DateTimePicker
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                mode="date"
                onChange={handleDateChange}
                themeVariant={scheme}
                value={date}
              />
            ) : null}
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
    maxHeight: '92%',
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
  textArea: {
    minHeight: 72,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 10,
  },
  columnField: {
    flex: 1,
  },
  dateButton: {
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 14,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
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
