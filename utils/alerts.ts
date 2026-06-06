import { Alert } from 'react-native';

type ConfirmDeleteOptions = {
  title: string;
  message: string;
  onConfirm: () => void;
};

export function confirmDelete({ title, message, onConfirm }: ConfirmDeleteOptions) {
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    {
      text: 'Hapus',
      style: 'destructive',
      onPress: onConfirm,
    },
  ]);
}
