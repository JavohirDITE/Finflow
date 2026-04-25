"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { getPeriodSummary, getCategoryBreakdown, getDailyTrend } from "@/lib/api";
import {
  formatUZS,
  formatUZSShort,
  formatDateShort,
  getCurrentMonthRange,
  getPreviousMonthRange,
} from "@/lib/format";

const COLORS = [
  "#10b981", "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1",
  "#8b5cf6", "#a855f7", "#ec4899", "#f43f5e", "#f97316",
  "#eab308", "#84cc16",
];

export default function AnalyticsPage() {
  const [incomeBreakdown, setIncomeBreakdown] = useState<
    { id: string; name: string; icon: string; total: number }[]
  >([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState<
    { id: string; name: string; icon: string; total: number }[]
  >([]);
  const [dailyTrend, setDailyTrend] = useState<
    { date: string; income: number; expense: number }[]
  >([]);
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [prevIncome, setPrevIncome] = useState(0);
  const [prevExpenses, setPrevExpenses] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const current = getCurrentMonthRange();
      const prev = getPreviousMonthRange();

      const [curSummary, prevSummary, incBd, expBd, trend] = await Promise.all([
        getPeriodSummary(current.from, current.to),
        getPeriodSummary(prev.from, prev.to),
        getCategoryBreakdown(current.from, current.to, "income"),
        getCategoryBreakdown(current.from, current.to, "expense"),
        getDailyTrend(current.from, current.to),
      ]);

      setIncome(curSummary.totalIncome);
      setExpenses(curSummary.totalExpenses);
      setPrevIncome(prevSummary.totalIncome);
      setPrevExpenses(prevSummary.totalExpenses);
      setIncomeBreakdown(incBd);
      setExpenseBreakdown(expBd);
      setDailyTrend(trend);
    } catch (err) {
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="size-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const incomeChange = prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : 0;
  const expenseChange = prevExpenses > 0 ? ((expenses - prevExpenses) / prevExpenses) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Аналитика</h1>
        <p className="text-sm text-muted-foreground">Анализ финансов за текущий месяц</p>
      </div>

      {/* Period comparison cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">
                  Доходы vs прошлый месяц
                </p>
                <p className="text-2xl font-bold">{formatUZS(income)}</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Было: {formatUZS(prevIncome)}
                </p>
              </div>
              <div className={`flex items-center gap-1 text-sm font-semibold ${incomeChange >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {incomeChange >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {incomeChange >= 0 ? "+" : ""}{incomeChange.toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">
                  Расходы vs прошлый месяц
                </p>
                <p className="text-2xl font-bold">{formatUZS(expenses)}</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Было: {formatUZS(prevExpenses)}
                </p>
              </div>
              <div className={`flex items-center gap-1 text-sm font-semibold ${expenseChange <= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {expenseChange <= 0 ? <ArrowDownRight className="size-4" /> : <ArrowUpRight className="size-4" />}
                {expenseChange >= 0 ? "+" : ""}{expenseChange.toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trend chart */}
      <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-base">Динамика доходов и расходов</CardTitle>
          <CardDescription>По дням за текущий месяц</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            {dailyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend}>
                  <defs>
                    <linearGradient id="aIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="aExpenseGrad" x1="0" y1="0" x2="0" y2="1">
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
                    tickFormatter={(v) => formatUZSShort(v)}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(23,23,23,0.95)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: any, name: any) => [
                      formatUZS(Number(value)),
                      name === "income" ? "Доход" : "Расход",
                    ]}
                    labelFormatter={(l) => formatDateShort(l as string)}
                  />
                  <Legend formatter={(v) => (v === "income" ? "Доходы" : "Расходы")} />
                  <Area type="monotone" dataKey="income" stroke="#10b981" fill="url(#aIncomeGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="expense" stroke="#f43f5e" fill="url(#aExpenseGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                Нет данных за текущий месяц
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Category breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense breakdown */}
        <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="size-4 text-rose-400" />
              Расходы по категориям
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expenseBreakdown.length > 0 ? (
              <div className="flex flex-col lg:flex-row items-center gap-6">
                <div className="w-[180px] h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseBreakdown}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                      >
                        {expenseBreakdown.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "rgba(23,23,23,0.95)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(value: any) => [formatUZS(Number(value))]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2 w-full">
                  {expenseBreakdown.map((cat, i) => (
                    <div key={cat.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="size-3 rounded-full"
                          style={{ background: COLORS[i % COLORS.length] }}
                        />
                        <span>{cat.icon} {cat.name}</span>
                      </div>
                      <span className="font-medium tabular-nums text-rose-400">
                        {formatUZS(cat.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Нет данных</p>
            )}
          </CardContent>
        </Card>

        {/* Income breakdown */}
        <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="size-4 text-emerald-400" />
              Доходы по категориям
            </CardTitle>
          </CardHeader>
          <CardContent>
            {incomeBreakdown.length > 0 ? (
              <div className="flex flex-col lg:flex-row items-center gap-6">
                <div className="w-[180px] h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={incomeBreakdown}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                      >
                        {incomeBreakdown.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "rgba(23,23,23,0.95)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(value: any) => [formatUZS(Number(value))]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2 w-full">
                  {incomeBreakdown.map((cat, i) => (
                    <div key={cat.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="size-3 rounded-full"
                          style={{ background: COLORS[i % COLORS.length] }}
                        />
                        <span>{cat.icon} {cat.name}</span>
                      </div>
                      <span className="font-medium tabular-nums text-emerald-400">
                        {formatUZS(cat.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Нет данных</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top expenses bar chart */}
      {expenseBreakdown.length > 0 && (
        <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-base">Топ расходов</CardTitle>
            <CardDescription>Категории по объёму трат</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseBreakdown.slice(0, 8)} layout="vertical">
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#888" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatUZSShort(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "#ccc" }}
                    axisLine={false}
                    tickLine={false}
                    width={120}
                    tickFormatter={(v) => {
                      const cat = expenseBreakdown.find((c) => c.name === v);
                      return cat ? `${cat.icon} ${v}` : v;
                    }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(23,23,23,0.95)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: any) => [formatUZS(Number(value)), "Расход"]}
                  />
                  <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                    {expenseBreakdown.slice(0, 8).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
