import { supabase } from "./supabase";
import type { Category, Transaction, TransactionType } from "./types";

// ─── Categories ───

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("type")
    .order("name");
  if (error) throw error;
  return data || [];
}

export async function createCategory(
  name: string,
  type: TransactionType,
  icon: string = "📁"
): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .insert({ name, type, icon, is_default: false })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateCategory(
  id: string,
  updates: Partial<Pick<Category, "name" | "icon">>
): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}

// ─── Transactions ───

export async function getTransactions(filters?: {
  type?: TransactionType;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ data: Transaction[]; count: number }> {
  let query = supabase
    .from("transactions")
    .select("*, categories(*)", { count: "exact" })
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters?.type) {
    query = query.eq("type", filters.type);
  }
  if (filters?.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters?.dateFrom) {
    query = query.gte("date", filters.dateFrom);
  }
  if (filters?.dateTo) {
    query = query.lte("date", filters.dateTo);
  }
  if (filters?.search) {
    query = query.ilike("note", `%${filters.search}%`);
  }
  if (filters?.limit) {
    const offset = filters.offset || 0;
    query = query.range(offset, offset + filters.limit - 1);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { data: data || [], count: count || 0 };
}

export async function createTransaction(tx: {
  amount: number;
  type: TransactionType;
  category_id: string;
  note?: string;
  date?: string;
}): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      amount: tx.amount,
      type: tx.type,
      category_id: tx.category_id,
      note: tx.note || null,
      date: tx.date || new Date().toISOString().split("T")[0],
    })
    .select("*, categories(*)")
    .single();
  if (error) throw error;
  return data;
}

export async function updateTransaction(
  id: string,
  updates: Partial<Pick<Transaction, "amount" | "type" | "category_id" | "note" | "date">>
): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .update(updates)
    .eq("id", id)
    .select("*, categories(*)")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}

// ─── Summary / Analytics ───

export async function getPeriodSummary(dateFrom: string, dateTo: string) {
  const { data, error } = await supabase
    .from("transactions")
    .select("amount, type")
    .gte("date", dateFrom)
    .lte("date", dateTo);

  if (error) throw error;

  let totalIncome = 0;
  let totalExpenses = 0;

  (data || []).forEach((tx) => {
    if (tx.type === "income") totalIncome += Number(tx.amount);
    else totalExpenses += Number(tx.amount);
  });

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
  };
}

export async function getCategoryBreakdown(
  dateFrom: string,
  dateTo: string,
  type?: TransactionType
) {
  let query = supabase
    .from("transactions")
    .select("amount, type, category_id, categories(name, icon)")
    .gte("date", dateFrom)
    .lte("date", dateTo);

  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) throw error;

  const breakdown: Record<
    string,
    { name: string; icon: string; total: number; type: TransactionType }
  > = {};

  (data || []).forEach((tx) => {
    const catId = tx.category_id || "uncategorized";
    const cat = tx.categories as unknown as Category | null;
    if (!breakdown[catId]) {
      breakdown[catId] = {
        name: cat?.name || "Без категории",
        icon: cat?.icon || "📁",
        total: 0,
        type: tx.type as TransactionType,
      };
    }
    breakdown[catId].total += Number(tx.amount);
  });

  return Object.entries(breakdown)
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => b.total - a.total);
}

export async function getDailyTrend(dateFrom: string, dateTo: string) {
  const { data, error } = await supabase
    .from("transactions")
    .select("amount, type, date")
    .gte("date", dateFrom)
    .lte("date", dateTo)
    .order("date");

  if (error) throw error;

  const dailyMap: Record<string, { income: number; expense: number }> = {};

  (data || []).forEach((tx) => {
    if (!dailyMap[tx.date]) {
      dailyMap[tx.date] = { income: 0, expense: 0 };
    }
    if (tx.type === "income") {
      dailyMap[tx.date].income += Number(tx.amount);
    } else {
      dailyMap[tx.date].expense += Number(tx.amount);
    }
  });

  return Object.entries(dailyMap)
    .map(([date, vals]) => ({ date, ...vals }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
