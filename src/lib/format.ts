import { format, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subWeeks } from "date-fns";
import { ru } from "date-fns/locale";

export function formatUZS(value: number): string {
  return new Intl.NumberFormat("uz-UZ", {
    maximumFractionDigits: 0,
  }).format(value) + " сўм";
}

export function formatUZSShort(value: number): string {
  if (value >= 1_000_000_000) return (value / 1_000_000_000).toFixed(1) + " млрд";
  if (value >= 1_000_000) return (value / 1_000_000).toFixed(1) + " млн";
  if (value >= 1_000) return (value / 1_000).toFixed(0) + "K";
  return value.toString();
}

export function formatDateRu(dateStr: string): string {
  return format(new Date(dateStr), "d MMM yyyy", { locale: ru });
}

export function formatDateShort(dateStr: string): string {
  return format(new Date(dateStr), "d MMM", { locale: ru });
}

// Periods
export function getCurrentMonthRange(): { from: string; to: string } {
  const now = new Date();
  return {
    from: format(startOfMonth(now), "yyyy-MM-dd"),
    to: format(endOfMonth(now), "yyyy-MM-dd"),
  };
}

export function getPreviousMonthRange(): { from: string; to: string } {
  const prev = subMonths(new Date(), 1);
  return {
    from: format(startOfMonth(prev), "yyyy-MM-dd"),
    to: format(endOfMonth(prev), "yyyy-MM-dd"),
  };
}

export function getCurrentWeekRange(): { from: string; to: string } {
  const now = new Date();
  return {
    from: format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    to: format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd"),
  };
}

export function getPreviousWeekRange(): { from: string; to: string } {
  const prev = subWeeks(new Date(), 1);
  return {
    from: format(startOfWeek(prev, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    to: format(endOfWeek(prev, { weekStartsOn: 1 }), "yyyy-MM-dd"),
  };
}
