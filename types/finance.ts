export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  note?: string;
  date: string;
  createdAt: string;
  updatedAt?: string;
};

export type NewTransactionInput = {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  note?: string;
  date: string;
};

export type UpdateTransactionInput = Partial<Omit<Transaction, 'id' | 'createdAt'>>;
