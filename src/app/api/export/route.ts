import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import * as XLSX from "xlsx";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateFrom = searchParams.get("from");
  const dateTo = searchParams.get("to");

  try {
    let query = supabase
      .from("transactions")
      .select("amount, type, date, note, categories(name)")
      .order("date", { ascending: false });

    if (dateFrom) query = query.gte("date", dateFrom);
    if (dateTo) query = query.lte("date", dateTo);

    const { data, error } = await query;
    if (error) throw error;

    // Format for Excel
    const rows = (data || []).map((tx: any) => ({
      "Дата": tx.date,
      "Тип": tx.type === "income" ? "Доход" : "Расход",
      "Категория": tx.categories?.name || "Без категории",
      "Сумма (сўм)": Number(tx.amount),
      "Заметка": tx.note || "",
    }));

    // Add summary row
    const totalIncome = rows
      .filter((r: any) => r["Тип"] === "Доход")
      .reduce((s: number, r: any) => s + r["Сумма (сўм)"], 0);
    const totalExpense = rows
      .filter((r: any) => r["Тип"] === "Расход")
      .reduce((s: number, r: any) => s + r["Сумма (сўм)"], 0);

    rows.push({} as any); // Empty row
    rows.push({
      "Дата": "",
      "Тип": "ИТОГО Доходы",
      "Категория": "",
      "Сумма (сўм)": totalIncome,
      "Заметка": "",
    } as any);
    rows.push({
      "Дата": "",
      "Тип": "ИТОГО Расходы",
      "Категория": "",
      "Сумма (сўм)": totalExpense,
      "Заметка": "",
    } as any);
    rows.push({
      "Дата": "",
      "Тип": "БАЛАНС",
      "Категория": "",
      "Сумма (сўм)": totalIncome - totalExpense,
      "Заметка": "",
    } as any);

    // Create workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    ws["!cols"] = [
      { wch: 12 }, // Дата
      { wch: 10 }, // Тип
      { wch: 20 }, // Категория
      { wch: 18 }, // Сумма
      { wch: 35 }, // Заметка
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Транзакции");

    // Generate buffer
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="finflow-export-${new Date().toISOString().split("T")[0]}.xlsx"`,
      },
    });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
