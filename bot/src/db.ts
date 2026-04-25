import { config } from "dotenv";
config();

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

// ─── Types ───

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  icon: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: "income" | "expense";
  category_id: string | null;
  note: string | null;
  date: string;
  telegram_user: string | null;
  created_at: string;
  categories?: Category;
}

// ─── Queries ───

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, type, icon")
    .order("name");
  if (error) throw error;
  return data || [];
}

export async function findCategoryByName(
  name: string,
  type: "income" | "expense"
): Promise<Category | null> {
  // First try exact-ish match with ilike
  const { data } = await supabase
    .from("categories")
    .select("id, name, type, icon")
    .eq("type", type)
    .ilike("name", `%${name}%`)
    .limit(1);

  if (data && data.length > 0) return data[0];

  // Fallback: get all categories of this type and do local matching
  const all = await getCategories();
  const nameLower = name.toLowerCase();
  const match = all.find(
    (c) => c.type === type && c.name.toLowerCase().includes(nameLower)
  );
  return match || null;
}

export async function createTransaction(tx: {
  amount: number;
  type: "income" | "expense";
  category_id: string;
  note?: string;
  date?: string;
  telegram_user?: string;
}): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      amount: tx.amount,
      type: tx.type,
      category_id: tx.category_id,
      note: tx.note || null,
      date: tx.date || new Date().toISOString().split("T")[0],
      telegram_user: tx.telegram_user || null,
    })
    .select("*, categories(name, icon)")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteLastTransaction(
  telegramUser: string
): Promise<Transaction | null> {
  // Find last transaction by this user
  const { data: lastTx } = await supabase
    .from("transactions")
    .select("*")
    .eq("telegram_user", telegramUser)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!lastTx) return null;

  await supabase.from("transactions").delete().eq("id", lastTx.id);
  return lastTx;
}

export async function getSummary(
  dateFrom: string,
  dateTo: string
): Promise<{ totalIncome: number; totalExpenses: number }> {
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

  return { totalIncome, totalExpenses };
}

export async function getCategorySpending(
  dateFrom: string,
  dateTo: string,
  type: "income" | "expense"
) {
  const { data, error } = await supabase
    .from("transactions")
    .select("amount, categories(name, icon)")
    .eq("type", type)
    .gte("date", dateFrom)
    .lte("date", dateTo);

  if (error) throw error;

  const map: Record<string, { name: string; icon: string; total: number }> = {};

  (data || []).forEach((tx) => {
    const cat = tx.categories as unknown as Category | null;
    const name = cat?.name || "Без категории";
    const icon = cat?.icon || "📁";
    if (!map[name]) map[name] = { name, icon, total: 0 };
    map[name].total += Number(tx.amount);
  });

  return Object.values(map).sort((a, b) => b.total - a.total);
}
