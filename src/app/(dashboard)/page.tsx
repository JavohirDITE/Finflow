"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Inbox,
  Sparkles,
  Bot,
  Clock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/lib/types";
import { getTransactions, getPeriodSummary } from "@/lib/api";
import {
  formatUZS,
  getCurrentMonthRange,
  getPreviousMonthRange,
  formatDateRu,
} from "@/lib/format";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getDailyTrend } from "@/lib/api";
import { formatDateShort } from "@/lib/format";

/* ═══════════════════════════════════════════ */

function SummaryCard({
  title,
  value,
  icon: Icon,
  prevValue,
  gradient,
  iconBg,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  prevValue?: number;
  gradient: string;
  iconBg: string;
}) {
  const change =
    prevValue && prevValue > 0
      ? ((value - prevValue) / prevValue) * 100
      : undefined;

  return (
    <Card className="relative overflow-hidden border-border/40 bg-card/80 backdrop-blur-sm hover:border-border/60 transition-all duration-300 group">
      <div className={`absolute inset-x-0 top-0 h-[2px] ${gradient}`} />
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardDescription className="text-xs uppercase tracking-wider font-medium">
          {title}
        </CardDescription>
        <div className={`rounded-lg p-2 ${iconBg} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{formatUZS(value)}</div>
        {change !== undefined ? (
          <p className="text-xs mt-1 flex items-center gap-1">
            {change >= 0 ? (
              <ArrowUpRight className="size-3 text-emerald-400" />
            ) : (
              <ArrowDownRight className="size-3 text-rose-400" />
            )}
            <span className={change >= 0 ? "text-emerald-400" : "text-rose-400"}>
              {change >= 0 ? "+" : ""}
              {change.toFixed(1)}%
            </span>
            <span className="text-muted-foreground">vs прошлый мес.</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground mt-1">Текущий месяц</p>
        )}
      </CardContent>
    </Card>
  );
}

/* ═══════════════════════════════════════════ */

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <Card className="border-dashed border-2 border-border/50 bg-card/40 backdrop-blur-sm">
      <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 blur-2xl scale-150 animate-pulse" />
          <div className="relative flex items-center justify-center size-20 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20">
            <Inbox className="size-10 text-emerald-400/80" />
          </div>
          <div className="absolute -top-2 -right-2 animate-bounce">
            <Sparkles className="size-5 text-amber-400/60" />
          </div>
        </div>

        <h3 className="text-xl font-semibold mb-2">
          Добро пожаловать в{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
            FinFlow
          </span>!
        </h3>
        <p className="text-muted-foreground max-w-md text-sm leading-relaxed mb-8">
          У вас пока нет транзакций. Нажмите{" "}
          <span className="text-emerald-400 font-medium">«Быстрая запись»</span>{" "}
          или отправьте голосовое/текстовое сообщение нашему{" "}
          <span className="text-sky-400 font-medium">Telegram-боту</span> — он автоматически
          распознает доход или расход.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-lg mb-8">
          {[
            { icon: Bot, title: "Telegram-бот", desc: "Голосом или текстом из чата", color: "text-sky-400", bg: "bg-sky-500/10" },
            { icon: Clock, title: "Мгновенно", desc: "Данные появляются сразу", color: "text-amber-400", bg: "bg-amber-500/10" },
            { icon: TrendingUp, title: "Аналитика", desc: "Графики и тренды", color: "text-emerald-400", bg: "bg-emerald-500/10" },
          ].map((f) => (
            <div key={f.title} className="flex flex-col items-center gap-2 rounded-xl border border-border/30 bg-muted/30 px-4 py-4 hover:border-border/50 transition-colors">
              <div className={`rounded-lg p-2 ${f.bg}`}>
                <f.icon className={`size-4 ${f.color}`} />
              </div>
              <span className="text-xs font-medium">{f.title}</span>
              <span className="text-[11px] text-muted-foreground leading-tight text-center">{f.desc}</span>
            </div>
          ))}
        </div>

        <AddTransactionDialog onSuccess={onAdd} />
      </CardContent>
    </Card>
  );
}

/* ═══════════════════════════════════════════ */

export default function OverviewPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [prevIncome, setPrevIncome] = useState(0);
  const [prevExpenses, setPrevExpenses] = useState(0);
  const [dailyTrend, setDailyTrend] = useState<{ date: string; income: number; expense: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const current = getCurrentMonthRange();
      const prev = getPreviousMonthRange();

      const [txResult, curSummary, prevSummary, trend] = await Promise.all([
        getTransactions({ limit: 7 }),
        getPeriodSummary(current.from, current.to),
        getPeriodSummary(prev.from, prev.to),
        getDailyTrend(current.from, current.to),
      ]);

      setTransactions(txResult.data);
      setIncome(curSummary.totalIncome);
      setExpenses(curSummary.totalExpenses);
      setPrevIncome(prevSummary.totalIncome);
      setPrevExpenses(prevSummary.totalExpenses);
      setDailyTrend(trend);
    } catch (err) {
      console.error("Failed to load overview data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const netBalance = income - expenses;
  const prevNet = prevIncome - prevExpenses;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Загрузка данных...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Обзор</h1>
          <p className="text-sm text-muted-foreground">Показатели за текущий месяц</p>
        </div>
        <AddTransactionDialog onSuccess={loadData} />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title="Доходы"
          value={income}
          icon={TrendingUp}
          prevValue={prevIncome}
          gradient="bg-gradient-to-r from-emerald-500 to-teal-500"
          iconBg="bg-emerald-500/10 text-emerald-400"
        />
        <SummaryCard
          title="Расходы"
          value={expenses}
          icon={TrendingDown}
          prevValue={prevExpenses}
          gradient="bg-gradient-to-r from-rose-500 to-pink-500"
          iconBg="bg-rose-500/10 text-rose-400"
        />
        <SummaryCard
          title="Чистый баланс"
          value={netBalance}
          icon={Wallet}
          prevValue={prevNet !== 0 ? prevNet : undefined}
          gradient="bg-gradient-to-r from-sky-500 to-indigo-500"
          iconBg="bg-sky-500/10 text-sky-400"
        />
      </div>

      {/* Content */}
      {transactions.length === 0 ? (
        <EmptyState onAdd={loadData} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Trend chart */}
          <Card className="lg:col-span-3 border-border/40 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-base">Динамика за месяц</CardTitle>
              <CardDescription>Доходы и расходы по дням</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyTrend}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) => formatDateShort(d)}
                      tick={{ fontSize: 11, fill: "#888" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#888" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(0)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v)}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(23,23,23,0.95)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                      formatter={(value: any, name: any) => [
                        formatUZS(value),
                        name === "income" ? "Доход" : "Расход",
                      ]}
                      labelFormatter={(label) => formatDateShort(label as string)}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      stroke="#10b981"
                      fill="url(#incomeGrad)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      stroke="#f43f5e"
                      fill="url(#expenseGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Recent transactions */}
          <Card className="lg:col-span-2 border-border/40 bg-card/80 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Последние записи</CardTitle>
                <CardDescription>{transactions.length} транзакций</CardDescription>
              </div>
              <Link
                href="/transactions"
                className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
              >
                Все <ArrowRight className="size-3" />
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {transactions.slice(0, 7).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between py-2 border-b border-border/20 last:border-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg">{tx.categories?.icon || "📁"}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {tx.categories?.name || "Без категории"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {tx.note || formatDateRu(tx.date)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === "income" ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "−"}
                      {formatUZS(Number(tx.amount))}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
