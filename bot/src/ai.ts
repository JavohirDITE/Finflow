import OpenAI from "openai";
import { getCategories } from "./db.js";
import { config } from "dotenv";
config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export interface ParsedIntent {
  intent: "log_transaction" | "report" | "query" | "delete_last" | "help" | "unknown";
  type?: "income" | "expense";
  amount?: number;
  category?: string;
  note?: string;
  date?: string;
  reportPeriod?: "today" | "week" | "month" | "year";
  question?: string;
}

export async function parseUserMessage(text: string): Promise<ParsedIntent> {
  const categories = await getCategories();
  const catNames = categories.map((c) => `${c.name} (${c.type})`).join(", ");

  const prompt = `Ты — AI-ассистент финансового бота для малого бизнеса в Узбекистане. 
Определи намерение пользователя из его сообщения.

Доступные категории: ${catNames}

Возможные намерения:
1. "log_transaction" — запись дохода или расхода
2. "report" — запрос отчёта за период
3. "query" — вопрос о финансовых данных
4. "delete_last" — удалить последнюю запись
5. "help" — просьба о помощи
6. "unknown" — непонятно

Для "log_transaction" определи:
- type: "income" или "expense"
- amount: числовая сумма (в сўмах). 50к = 50000, 1млн = 1000000, 1.5м = 1500000, 5 000 000 = 5000000
- category: название ближайшей категории из списка
- note: краткая заметка (если есть контекст)
- date: дата YYYY-MM-DD (если упомянута "вчера" и т.д. — вычисли; иначе null)

Для "report" определи:
- reportPeriod: "today", "week", "month", или "year"

Текущая дата: ${new Date().toISOString().split("T")[0]}

Ответь ТОЛЬКО валидным JSON без markdown:
{"intent":"...","type":"...","amount":...,"category":"...","note":"...","date":null,"reportPeriod":null}

Сообщение: "${text}"`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
      max_tokens: 200,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return { intent: "unknown" };

    // Parse JSON (handle possible markdown wrapping)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { intent: "unknown" };

    const parsed = JSON.parse(jsonMatch[0]) as ParsedIntent;
    console.log("📋 Parsed intent:", JSON.stringify(parsed));
    return parsed;
  } catch (err) {
    console.error("OpenAI parsing error:", err);
    return { intent: "unknown" };
  }
}

export async function transcribeVoice(audioBuffer: Buffer): Promise<string> {
  try {
    // Create a File object from buffer for Whisper API
    const file = new File([audioBuffer], "voice.ogg", { type: "audio/ogg" });

    const response = await openai.audio.transcriptions.create({
      model: "whisper-1",
      file: file,
      language: "ru",
    });

    console.log("🎤 Transcription:", response.text);
    return response.text;
  } catch (err) {
    console.error("Whisper transcription error:", err);
    throw new Error("Не удалось расшифровать голосовое сообщение");
  }
}
