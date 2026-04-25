import { Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import { parseUserMessage, transcribeVoice, type ParsedIntent } from "./ai.js";
import {
  createTransaction,
  deleteLastTransaction,
  findCategoryByName,
  getCategories,
  getSummary,
  getCategorySpending,
} from "./db.js";
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  format,
} from "date-fns";

// Load .env
import { config } from "dotenv";
config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!);

// ─── Helpers ───

function formatUZS(amount: number): string {
  return new Intl.NumberFormat("ru-RU").format(amount) + " сўм";
}

function getPeriodRange(period: string): { from: string; to: string; label: string } {
  const now = new Date();
  switch (period) {
    case "today":
      const today = format(now, "yyyy-MM-dd");
      return { from: today, to: today, label: "сегодня" };
    case "week":
      return {
        from: format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd"),
        to: format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd"),
        label: "эту неделю",
      };
    case "month":
      return {
        from: format(startOfMonth(now), "yyyy-MM-dd"),
        to: format(endOfMonth(now), "yyyy-MM-dd"),
        label: "этот месяц",
      };
    case "year":
      return {
        from: format(startOfYear(now), "yyyy-MM-dd"),
        to: format(endOfYear(now), "yyyy-MM-dd"),
        label: "этот год",
      };
    default:
      return {
        from: format(startOfMonth(now), "yyyy-MM-dd"),
        to: format(endOfMonth(now), "yyyy-MM-dd"),
        label: "этот месяц",
      };
  }
}

// ─── Command: /start ───

bot.start(async (ctx) => {
  await ctx.reply(
    `👋 *Привет! Я — FinFlow Бот*\n\n` +
      `Я помогу вести учёт финансов вашего бизнеса. Просто пишите или отправляйте голосовые!\n\n` +
      `📝 *Примеры:*\n` +
      `• "Заплатили за аренду 5 млн"\n` +
      `• "Продали товар на 2.5 млн"\n` +
      `• "Получили 800к за услуги"\n` +
      `• "Сколько потратили за неделю?"\n` +
      `• "Отчёт за месяц"\n` +
      `• "Удали последнюю запись"\n\n` +
      `🎤 *Голосовые сообщения* тоже принимаю — говорите как обычно!\n\n` +
      `Валюта: 🇺🇿 сўм (UZS)`,
    { parse_mode: "Markdown" }
  );
});

// ─── Command: /help ───

bot.help(async (ctx) => {
  await ctx.reply(
    `📋 *Команды и возможности:*\n\n` +
      `💰 *Записать доход:* "Получили 1 млн за услуги"\n` +
      `💸 *Записать расход:* "Заплатили 500к за транспорт"\n` +
      `📊 *Отчёт:* "Отчёт за неделю" / "Сколько заработали за месяц?"\n` +
      `❌ *Удалить:* "Удали последнюю запись"\n` +
      `🎤 *Голосовые:* Просто запишите голосовое сообщение\n\n` +
      `/categories — Список категорий\n` +
      `/report — Отчёт за текущий месяц`,
    { parse_mode: "Markdown" }
  );
});

// ─── Command: /categories ───

bot.command("categories", async (ctx) => {
  try {
    const categories = await getCategories();
    const income = categories
      .filter((c) => c.type === "income")
      .map((c) => `  ${c.icon} ${c.name}`)
      .join("\n");
    const expense = categories
      .filter((c) => c.type === "expense")
      .map((c) => `  ${c.icon} ${c.name}`)
      .join("\n");

    await ctx.reply(
      `📁 *Категории:*\n\n` +
        `💰 *Доходы:*\n${income}\n\n` +
        `💸 *Расходы:*\n${expense}`,
      { parse_mode: "Markdown" }
    );
  } catch (err) {
    await ctx.reply("❌ Ошибка загрузки категорий");
  }
});

// ─── Command: /report ───

bot.command("report", async (ctx) => {
  await handleReport(ctx, "month");
});

// ─── Handle report ───

async function handleReport(ctx: any, period: string) {
  try {
    const range = getPeriodRange(period);
    const summary = await getSummary(range.from, range.to);
    const net = summary.totalIncome - summary.totalExpenses;

    const expenseBreakdown = await getCategorySpending(range.from, range.to, "expense");
    const incomeBreakdown = await getCategorySpending(range.from, range.to, "income");

    let msg = `📊 *Отчёт за ${range.label}:*\n\n`;
    msg += `💰 Доход: *${formatUZS(summary.totalIncome)}*\n`;
    msg += `💸 Расход: *${formatUZS(summary.totalExpenses)}*\n`;
    msg += `${net >= 0 ? "📈" : "📉"} Баланс: *${net >= 0 ? "+" : ""}${formatUZS(net)}*\n`;

    if (expenseBreakdown.length > 0) {
      msg += `\n💸 *Расходы по категориям:*\n`;
      expenseBreakdown.forEach((c) => {
        msg += `  ${c.icon} ${c.name}: ${formatUZS(c.total)}\n`;
      });
    }

    if (incomeBreakdown.length > 0) {
      msg += `\n💰 *Доходы по категориям:*\n`;
      incomeBreakdown.forEach((c) => {
        msg += `  ${c.icon} ${c.name}: ${formatUZS(c.total)}\n`;
      });
    }

    if (summary.totalIncome === 0 && summary.totalExpenses === 0) {
      msg += `\n_За ${range.label} нет записей._`;
    }

    await ctx.reply(msg, { parse_mode: "Markdown" });
  } catch (err) {
    console.error("Report error:", err);
    await ctx.reply("❌ Ошибка при формировании отчёта");
  }
}

// ─── Handle transaction logging ───

async function handleLogTransaction(ctx: any, parsed: ParsedIntent) {
  const telegramUser = ctx.from?.username || ctx.from?.id?.toString() || "unknown";

  if (!parsed.amount || parsed.amount <= 0) {
    await ctx.reply("🤔 Не смог определить сумму. Укажите, пожалуйста, точнее.\n\nНапример: *\"Потратили 500 000 на маркетинг\"*", { parse_mode: "Markdown" });
    return;
  }

  if (!parsed.type) {
    await ctx.reply("🤔 Не понял — это доход или расход? Уточните, пожалуйста.");
    return;
  }

  // Find category — load all and match locally
  let categoryId: string | null = null;
  let categoryName = "Без категории";
  let categoryIcon = "📁";

  const allCategories = await getCategories();
  console.log(`📂 Загружено категорий: ${allCategories.length}`);
  
  if (allCategories.length === 0) {
    console.error("⚠️ Таблица categories ПУСТА! Запустите SQL-схему.");
    await ctx.reply("⚠️ В базе нет категорий. Запустите SQL-схему в Supabase.");
    return;
  }

  const typeCategories = allCategories.filter((c) => c.type === parsed.type);
  console.log(`📂 Категорий типа '${parsed.type}': ${typeCategories.length} — ${typeCategories.map(c => c.name).join(", ")}`);

  if (parsed.category) {
    const searchName = parsed.category.toLowerCase();
    // Try to find by name match
    const match = typeCategories.find(
      (c) => c.name.toLowerCase().includes(searchName) || searchName.includes(c.name.toLowerCase())
    );
    if (match) {
      categoryId = match.id;
      categoryName = match.name;
      categoryIcon = match.icon;
      console.log(`✅ Найдена категория: ${match.name}`);
    } else {
      console.log(`⚠️ Категория '${parsed.category}' не найдена, ищу fallback...`);
    }
  }

  // Fallback: "Прочий расход" / "Прочий доход"
  if (!categoryId) {
    const fallbackName = parsed.type === "expense" ? "Прочий расход" : "Прочий доход";
    const fallback = typeCategories.find((c) => c.name === fallbackName);
    if (fallback) {
      categoryId = fallback.id;
      categoryName = fallback.name;
      categoryIcon = fallback.icon;
      console.log(`📂 Fallback категория: ${fallback.name}`);
    }
  }

  // Ultimate fallback: just use first category of matching type
  if (!categoryId && typeCategories.length > 0) {
    const first = typeCategories[0];
    categoryId = first.id;
    categoryName = first.name;
    categoryIcon = first.icon;
    console.log(`📂 Используем первую категорию: ${first.name}`);
  }

  if (!categoryId) {
    await ctx.reply("❌ Не удалось определить категорию. Таблица categories может быть пуста.");
    return;
  }

  try {
    const tx = await createTransaction({
      amount: parsed.amount,
      type: parsed.type,
      category_id: categoryId,
      note: parsed.note || undefined,
      date: parsed.date || undefined,
      telegram_user: telegramUser,
    });

    const typeEmoji = parsed.type === "income" ? "💰" : "💸";
    const typeLabel = parsed.type === "income" ? "Доход" : "Расход";

    await ctx.reply(
      `✅ *Записано!*\n\n` +
        `${typeEmoji} ${typeLabel}: *${formatUZS(parsed.amount)}*\n` +
        `${categoryIcon} Категория: *${categoryName}*\n` +
        `📅 Дата: ${parsed.date || new Date().toISOString().split("T")[0]}\n` +
        (parsed.note ? `📝 ${parsed.note}\n` : "") +
        `\n_Чтобы отменить, напишите "удали последнюю запись"_`,
      { parse_mode: "Markdown" }
    );
  } catch (err) {
    console.error("Transaction creation error:", err);
    await ctx.reply("❌ Ошибка при сохранении. Попробуйте ещё раз.");
  }
}

// ─── Process AI-parsed message ───

async function processMessage(ctx: any, text: string) {
  try {
    await ctx.sendChatAction("typing");
    const parsed = await parseUserMessage(text);

    switch (parsed.intent) {
      case "log_transaction":
        await handleLogTransaction(ctx, parsed);
        break;

      case "report":
        await handleReport(ctx, parsed.reportPeriod || "month");
        break;

      case "query":
        // For queries, use report as fallback
        await handleReport(ctx, parsed.reportPeriod || "month");
        break;

      case "delete_last": {
        const telegramUser = ctx.from?.username || ctx.from?.id?.toString() || "unknown";
        const deleted = await deleteLastTransaction(telegramUser);
        if (deleted) {
          await ctx.reply(
            `🗑️ *Удалена последняя запись:*\n` +
              `${deleted.type === "income" ? "💰" : "💸"} ${formatUZS(Number(deleted.amount))}\n` +
              `📅 ${deleted.date}`,
            { parse_mode: "Markdown" }
          );
        } else {
          await ctx.reply("🤷 У вас нет записей для удаления.");
        }
        break;
      }

      case "help":
        await ctx.reply(
          `📋 *Что я умею:*\n\n` +
            `• Записывать доходы и расходы\n` +
            `• Принимать голосовые сообщения\n` +
            `• Показывать отчёты за период\n` +
            `• Удалять последнюю запись\n\n` +
            `Просто пишите или говорите естественно! 🎤`,
          { parse_mode: "Markdown" }
        );
        break;

      default:
        await ctx.reply(
          "🤔 Не совсем понял. Попробуйте написать яснее.\n\n" +
            "Примеры:\n" +
            '• "Потратили 200к на логистику"\n' +
            '• "Пришло 1.5 млн за продажи"\n' +
            '• "Отчёт за неделю"'
        );
    }
  } catch (err) {
    console.error("Message processing error:", err);
    await ctx.reply("❌ Произошла ошибка. Попробуйте ещё раз через минуту.");
  }
}

// ─── Text messages ───

bot.on(message("text"), async (ctx) => {
  await processMessage(ctx, ctx.message.text);
});

// ─── Voice messages ───

bot.on(message("voice"), async (ctx) => {
  try {
    await ctx.sendChatAction("typing");
    await ctx.reply("🎤 Расшифровываю голосовое...");

    // Download voice file
    const fileLink = await ctx.telegram.getFileLink(ctx.message.voice.file_id);
    const response = await fetch(fileLink.href);
    const buffer = Buffer.from(await response.arrayBuffer());

    // Transcribe with Gemini
    const transcription = await transcribeVoice(buffer);
    await ctx.reply(`📝 Распознано: _"${transcription}"_`, { parse_mode: "Markdown" });

    // Process the transcribed text
    await processMessage(ctx, transcription);
  } catch (err) {
    console.error("Voice handling error:", err);
    await ctx.reply("❌ Не удалось обработать голосовое сообщение. Попробуйте отправить текстом.");
  }
});

// ─── Launch ───

console.log("⏳ Запускаю бота...");
console.log("   Token:", process.env.TELEGRAM_BOT_TOKEN ? "✓ установлен" : "✗ НЕ НАЙДЕН");

bot.launch({ dropPendingUpdates: true })
  .then(() => {
    console.log("🤖 FinFlow Bot запущен!");
    console.log(`   Бот: @${bot.botInfo?.username}`);
  })
  .catch((err) => {
    console.error("❌ Ошибка запуска бота:", err.message);
    process.exit(1);
  });

// Graceful shutdown
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
