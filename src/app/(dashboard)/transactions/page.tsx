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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import {
  Search,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Check,
  Loader2,
  Download,
} from "lucide-react";
import type { Transaction, Category, TransactionType } from "@/lib/types";
import {
  getTransactions,
  getCategories,
  updateTransaction,
  deleteTransaction,
} from "@/lib/api";
import { formatUZS, formatDateRu } from "@/lib/format";

const PAGE_SIZE = 15;

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [search, setSearch] = useState("");

  // Inline editing
  const [editId, setEditId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [txResult, cats] = await Promise.all([
        getTransactions({
          type: filterType !== "all" ? (filterType as TransactionType) : undefined,
          categoryId: filterCategory !== "all" ? filterCategory : undefined,
          dateFrom: filterDateFrom || undefined,
          dateTo: filterDateTo || undefined,
          search: search || undefined,
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
        }),
        getCategories(),
      ]);
      setTransactions(txResult.data);
      setTotal(txResult.count);
      setCategories(cats);
    } catch (err) {
      console.error("Failed to load transactions:", err);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterCategory, filterDateFrom, filterDateTo, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset page on filter change
  useEffect(() => {
    setPage(0);
  }, [filterType, filterCategory, filterDateFrom, filterDateTo, search]);

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить эту транзакцию?")) return;
    try {
      await deleteTransaction(id);
      loadData();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const startEdit = (tx: Transaction) => {
    setEditId(tx.id);
    setEditAmount(String(tx.amount));
    setEditNote(tx.note || "");
  };

  const saveEdit = async () => {
    if (!editId) return;
    setSaving(true);
    try {
      await updateTransaction(editId, {
        amount: parseFloat(editAmount),
        note: editNote || undefined,
      });
      setEditId(null);
      loadData();
    } catch (err) {
      console.error("Failed to update:", err);
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Транзакции</h1>
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "запись" : total < 5 ? "записи" : "записей"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2 cursor-pointer border-border/50"
            onClick={() => {
              const params = new URLSearchParams();
              if (filterDateFrom) params.set("from", filterDateFrom);
              if (filterDateTo) params.set("to", filterDateTo);
              window.open(`/api/export?${params.toString()}`, "_blank");
            }}
          >
            <Download className="size-4" />
            Excel
          </Button>
          <AddTransactionDialog onSuccess={loadData} />
        </div>
      </div>

      {/* Filters */}
      <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search */}
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по заметке..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Type filter */}
            <Select value={filterType} onValueChange={(val) => setFilterType(val ?? "all")}>
              <SelectTrigger>
                <SelectValue placeholder="Тип" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все типы</SelectItem>
                <SelectItem value="income">💰 Доходы</SelectItem>
                <SelectItem value="expense">💸 Расходы</SelectItem>
              </SelectContent>
            </Select>

            {/* Date from */}
            <Input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              placeholder="Дата от"
            />

            {/* Date to */}
            <Input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              placeholder="Дата до"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="size-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Search className="size-10 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground text-sm">Транзакции не найдены</p>
              <p className="text-muted-foreground/60 text-xs mt-1">
                Попробуйте изменить фильтры
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-xs uppercase tracking-wider">Дата</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Категория</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Заметка</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">Сумма</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right w-[100px]">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow
                    key={tx.id}
                    className="border-border/30 hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDateRu(tx.date)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${
                          tx.type === "income"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400"
                        }`}
                      >
                        {tx.type === "income" ? (
                          <ArrowUpRight className="size-3" />
                        ) : (
                          <ArrowDownRight className="size-3" />
                        )}
                        {tx.categories?.icon} {tx.categories?.name || "Без категории"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[250px]">
                      {editId === tx.id ? (
                        <Input
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          className="h-7 text-xs"
                          placeholder="Заметка..."
                        />
                      ) : (
                        <span className="truncate block">{tx.note || "—"}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editId === tx.id ? (
                        <Input
                          type="number"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          className="h-7 text-xs w-32 ml-auto text-right"
                        />
                      ) : (
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            tx.type === "income" ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "−"}
                          {formatUZS(Number(tx.amount))}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editId === tx.id ? (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={saveEdit}
                            disabled={saving}
                            className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                          >
                            {saving ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setEditId(null)}
                            className="text-muted-foreground cursor-pointer"
                          >
                            <X className="size-3" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => startEdit(tx)}
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <Pencil className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDelete(tx.id)}
                            className="text-muted-foreground hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/30">
              <p className="text-xs text-muted-foreground">
                Страница {page + 1} из {totalPages}
              </p>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                  className="cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
