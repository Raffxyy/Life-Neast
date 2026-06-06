export type Budget = {
  id: string;
  userId: string;
  category: string;
  limitAmount: number;
  periodMonth: number;
  periodYear: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type NewBudgetInput = {
  category: string;
  limitAmount: number;
  periodMonth: number;
  periodYear: number;
  isActive?: boolean;
};

export type UpdateBudgetInput = Partial<Omit<Budget, 'id' | 'userId' | 'createdAt'>>;

export type BudgetUsage = {
  budget: Budget;
  usedAmount: number;
  remainingAmount: number;
  percentage: number;
  status: 'safe' | 'warning' | 'over';
};

export type BudgetSummary = {
  totalBudget: number;
  totalUsed: number;
  remainingBudget: number;
  overBudgetCount: number;
  items: BudgetUsage[];
};
