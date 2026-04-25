"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Plus,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  Loader2,
  Tags,
} from "lucide-react";
import type { Category, TransactionType } from "@/lib/types";
import { getCategories, createCategory, updateCategory, deleteCategory } from "@/lib/api";

const EMOJI_OPTIONS = [
  "💰", "💵", "💸", "🏢", "👥", "📦", "🚛", "📣", "💡", "📱",
  "🏛️", "🖊️", "🚗", "🍽️", "💻", "📋", "🛠️", "📈", "🔄", "✈️",
  "🎯", "⚡", "🔧", "📊", "🎁", "🏪", "🏭", "💎", "🔑", "📁",
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<TransactionType>("expense");
  const [newIcon, setNewIcon] = useState("📁");
  const [creating, setCreating] = useState(false);

  // Edit form
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createCategory(newName.trim(), newType, newIcon);
      setNewName("");
      setNewIcon("📁");
      setCreateOpen(false);
      loadCategories();
    } catch (err) {
      console.error("Failed to create category:", err);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async () => {
    if (!editId || !editName.trim()) return;
    setSaving(true);
    try {
      await updateCategory(editId, { name: editName.trim(), icon: editIcon });
      setEditId(null);
      loadCategories();
    } catch (err) {
      console.error("Failed to update category:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить эту категорию? Транзакции останутся без категории.")) return;
    try {
      await deleteCategory(id);
      loadCategories();
    } catch (err) {
      console.error("Failed to delete category:", err);
    }
  };

  const startEdit = (cat: Category) => {
    setEditId(cat.id);
    setEditName(cat.name);
    setEditIcon(cat.icon);
  };

  const incomeCategories = categories.filter((c) => c.type === "income");
  const expenseCategories = categories.filter((c) => c.type === "expense");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="size-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const CategoryGrid = ({
    items,
    type,
  }: {
    items: Category[];
    type: "income" | "expense";
  }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((cat) => (
        <div
          key={cat.id}
          className={`flex items-center justify-between rounded-xl border p-4 transition-all ${
            type === "income"
              ? "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/30"
              : "border-rose-500/20 bg-rose-500/5 hover:border-rose-500/30"
          }`}
        >
          {editId === cat.id ? (
            <div className="flex items-center gap-2 flex-1">
              <select
                value={editIcon}
                onChange={(e) => setEditIcon(e.target.value)}
                className="text-lg bg-transparent cursor-pointer"
              >
                {EMOJI_OPTIONS.map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-8 text-sm flex-1"
              />
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={handleUpdate}
                disabled={saving}
                className="text-emerald-400 cursor-pointer"
              >
                {saving ? <Loader2 className="size-3 animate-spin" /> : <span className="text-xs">✓</span>}
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setEditId(null)}
                className="text-muted-foreground cursor-pointer"
              >
                ✕
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="text-xl">{cat.icon}</span>
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  {cat.is_default && (
                    <span className="text-[10px] text-muted-foreground">По умолчанию</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => startEdit(cat)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Pencil className="size-3" />
                </Button>
                {!cat.is_default && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleDelete(cat.id)}
                    className="text-muted-foreground hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Категории</h1>
          <p className="text-sm text-muted-foreground">
            {categories.length} категорий
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            className={cn(
              buttonVariants({ size: "lg" }),
              "gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 border-0 cursor-pointer"
            )}
          >
            <Plus className="size-5" />
            Новая категория
          </DialogTrigger>

          <DialogContent className="sm:max-w-[420px] border-border/50 bg-card/95 backdrop-blur-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Tags className="size-5 text-emerald-400" />
                Создать категорию
              </DialogTitle>
              <DialogDescription>
                Добавьте свою категорию для доходов или расходов.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              {/* Type */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewType("income")}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border ${
                    newType === "income"
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-muted/50 text-muted-foreground border-transparent hover:bg-muted"
                  }`}
                >
                  <TrendingUp className="size-4" />
                  Доход
                </button>
                <button
                  type="button"
                  onClick={() => setNewType("expense")}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all cursor-pointer border ${
                    newType === "expense"
                      ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                      : "bg-muted/50 text-muted-foreground border-transparent hover:bg-muted"
                  }`}
                >
                  <TrendingDown className="size-4" />
                  Расход
                </button>
              </div>

              {/* Icon */}
              <div className="grid gap-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Иконка
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewIcon(emoji)}
                      className={`size-9 flex items-center justify-center rounded-lg text-lg transition-all cursor-pointer border ${
                        newIcon === emoji
                          ? "border-emerald-500/50 bg-emerald-500/10 scale-110"
                          : "border-transparent bg-muted/30 hover:bg-muted/50"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div className="grid gap-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Название
                </Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Например: Реклама"
                  className="h-11"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <DialogClose className={cn(buttonVariants({ variant: "ghost" }), "cursor-pointer")}>
                Отмена
              </DialogClose>
              <Button
                onClick={handleCreate}
                disabled={!newName.trim() || creating}
                className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 border-0 text-white gap-2 cursor-pointer"
              >
                {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Создать
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Expense categories */}
      <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingDown className="size-4 text-rose-400" />
            Расходные категории
          </CardTitle>
          <CardDescription>{expenseCategories.length} категорий</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryGrid items={expenseCategories} type="expense" />
        </CardContent>
      </Card>

      {/* Income categories */}
      <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="size-4 text-emerald-400" />
            Доходные категории
          </CardTitle>
          <CardDescription>{incomeCategories.length} категорий</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryGrid items={incomeCategories} type="income" />
        </CardContent>
      </Card>
    </div>
  );
}
