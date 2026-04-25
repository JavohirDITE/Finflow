"use client";

import { useState, useEffect } from "react";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Loader2,
} from "lucide-react";
import type { Category, TransactionType } from "@/lib/types";
import { getCategories, createTransaction } from "@/lib/api";

interface AddTransactionDialogProps {
  onSuccess?: () => void;
  triggerClassName?: string;
  triggerLabel?: string;
}

export function AddTransactionDialog({
  onSuccess,
  triggerClassName,
  triggerLabel = "Быстрая запись",
}: AddTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    if (open) {
      getCategories().then(setCategories).catch(console.error);
    }
  }, [open]);

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleSubmit = async () => {
    if (!amount || !categoryId) return;
    setLoading(true);
    try {
      await createTransaction({
        amount: parseFloat(amount),
        type,
        category_id: categoryId,
        note: note || undefined,
        date,
      });
      // Reset
      setAmount("");
      setCategoryId("");
      setNote("");
      setType("expense");
      setDate(new Date().toISOString().split("T")[0]);
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      console.error("Failed to create transaction:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({ size: "lg" }),
          "gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 border-0 cursor-pointer",
          triggerClassName
        )}
      >
        <Plus className="size-5" />
        {triggerLabel}
      </DialogTrigger>

      <DialogContent className="sm:max-w-[480px] border-border/50 bg-card/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="size-5 text-emerald-400" />
            Новая транзакция
          </DialogTitle>
          <DialogDescription>
            Добавьте доход или расход — данные сохранятся автоматически.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 py-4">
          {/* Type toggle */}
          <div className="grid gap-2">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Тип операции
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setType("income"); setCategoryId(""); }}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer border ${
                  type === "income"
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-sm shadow-emerald-500/10"
                    : "bg-muted/50 text-muted-foreground border-transparent hover:bg-muted"
                }`}
              >
                <TrendingUp className="size-4" />
                Доход
              </button>
              <button
                type="button"
                onClick={() => { setType("expense"); setCategoryId(""); }}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer border ${
                  type === "expense"
                    ? "bg-rose-500/15 text-rose-400 border-rose-500/30 shadow-sm shadow-rose-500/10"
                    : "bg-muted/50 text-muted-foreground border-transparent hover:bg-muted"
                }`}
              >
                <TrendingDown className="size-4" />
                Расход
              </button>
            </div>
          </div>

          {/* Amount */}
          <div className="grid gap-2">
            <Label htmlFor="amount" className="text-muted-foreground text-xs uppercase tracking-wider">
              Сумма (сўм)
            </Label>
            <Input
              id="amount"
              type="number"
              min="0"
              step="1000"
              placeholder="Например: 500000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-lg font-semibold h-11"
            />
          </div>

          {/* Date */}
          <div className="grid gap-2">
            <Label htmlFor="tx-date" className="text-muted-foreground text-xs uppercase tracking-wider">
              Дата
            </Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11"
            />
          </div>

          {/* Category */}
          <div className="grid gap-2">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Категория
            </Label>
            <Select value={categoryId} onValueChange={(val) => setCategoryId(val ?? "")}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Выберите категорию" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="grid gap-2">
            <Label htmlFor="note" className="text-muted-foreground text-xs uppercase tracking-wider">
              Заметка <span className="text-muted-foreground/60 normal-case tracking-normal">(необязательно)</span>
            </Label>
            <Textarea
              id="note"
              placeholder="Например: Оплата от клиента ООО «Рога»"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none min-h-[72px]"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <DialogClose className={cn(buttonVariants({ variant: "ghost" }), "cursor-pointer")}>
            Отмена
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={!amount || !categoryId || loading}
            className={`gap-2 cursor-pointer ${
              type === "income"
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 border-0 text-white"
                : "bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 border-0 text-white"
            }`}
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            {loading ? "Сохранение..." : "Добавить"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
