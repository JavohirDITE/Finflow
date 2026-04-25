export type TransactionType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  is_default: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category_id: string | null;
  note: string | null;
  date: string;
  telegram_user: string | null;
  created_at: string;
  // Joined
  categories?: Category;
}

export interface PeriodSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
}
