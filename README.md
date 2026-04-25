# FinFlow — Финансовый менеджер для бизнеса

> Telegram-бот + Web-дашборд для управления финансами малого бизнеса в Узбекистане

## 🎯 Product Brief

**Для кого:** Малый и средний бизнес в Узбекистане, где финансовый учёт ведётся голосовыми в WhatsApp, бумажными тетрадями или хаотичными Excel-файлами.

**Проблема:** Нет единого места, где команда и владелец могут видеть: что приходит, что уходит, и куда уходят деньги. 

**Решение:** FinFlow — Telegram-бот, которому можно просто сказать голосом «Заплатили за аренду 5 миллионов», и это мгновенно отобразится в удобном web-дашборде для руководства.

**V2:** Мультипользовательские роли (бухгалтер / руководитель), бюджетирование по категориям с алертами, интеграция с банковскими выписками, мобильное приложение.

## 🏗️ Архитектура

```
┌─────────────────┐     ┌──────────────┐     ┌──────────────┐
│  Telegram Bot   │────▶│   OpenAI     │     │   Supabase   │
│  (голос/текст)  │     │  GPT-4o-mini │     │  PostgreSQL  │
│                 │     │  Whisper     │     │              │
└────────┬────────┘     └──────────────┘     └──────┬───────┘
         │                                          │
         └──────────────────────────────────────────┘
                              │
                    ┌─────────┴──────────┐
                    │  Next.js Dashboard │
                    │  (4 страницы)      │
                    └────────────────────┘
```

## ✨ Возможности

### 🤖 Telegram Bot
- ✅ Приём **голосовых** и **текстовых** сообщений
- ✅ AI-транскрипция (OpenAI Whisper)
- ✅ AI-парсинг намерений (GPT-4o-mini)
- ✅ Запись доходов и расходов на естественном языке
- ✅ Отчёты за период («сколько потратили за неделю?»)
- ✅ Удаление последней записи
- ✅ 18 категорий для узбекского бизнеса
- ✅ Валюта: UZS (сўм)

### 📊 Web Dashboard
- ✅ **Обзор** — метрики, сравнение с прошлым месяцем, тренд-график, последние записи
- ✅ **Транзакции** — полный список, фильтры, поиск, inline edit/delete, пагинация
- ✅ **Аналитика** — графики доходов/расходов, пай-чарты по категориям, топ расходов
- ✅ **Категории** — CRUD, эмодзи-иконки, разделение income/expense
- ✅ **Quick Add** — добавление транзакции без Telegram
- ✅ **Empty State** — onboarding для новых пользователей
- ✅ **Экспорт в Excel** — скачивание отчёта в .xlsx

### 🌟 Бонусная фича: Экспорт в Excel
Бизнесу нужны отчёты для бухгалтерии и налоговой. Кнопка «Excel» на странице транзакций скачивает готовый .xlsx файл с итогами по доходам, расходам и балансу.

## 🚀 Быстрый старт

### Требования
- Node.js 18+
- Аккаунт Supabase
- Telegram Bot Token (от @BotFather)
- OpenAI API Key

### 1. Клонирование и установка

```bash
git clone https://github.com/YOUR_USERNAME/finflow.git
cd finflow

# Dashboard
npm install

# Bot
cd bot
npm install
cd ..
```

### 2. Настройка переменных окружения

**Dashboard** — создайте `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

**Bot** — создайте `bot/.env`:
```
TELEGRAM_BOT_TOKEN=your-telegram-token
OPENAI_API_KEY=sk-your-openai-key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

### 3. База данных

1. Откройте Supabase Dashboard → SQL Editor
2. Выполните содержимое `supabase-schema.sql`
3. ‼️ Убедитесь, что RLS отключён для таблиц `categories` и `transactions`

### 4. Запуск

```bash
# Терминал 1 — Dashboard
npm run dev

# Терминал 2 — Bot
cd bot
npm run dev
```

- Dashboard: http://localhost:3000
- Bot: @businessfinancemanager_kolos_bot

## 🛠️ Стек технологий

| Компонент | Технология |
|-----------|-----------|
| Frontend | Next.js 16, React 19, TypeScript |
| Стили | Tailwind CSS v4, shadcn/ui |
| Графики | Recharts |
| База данных | Supabase (PostgreSQL) |
| Telegram Bot | Telegraf |
| AI — Текст | OpenAI GPT-4o-mini |
| AI — Голос | OpenAI Whisper |
| Экспорт | SheetJS (xlsx) |

## 📁 Структура проекта

```
finflow/
├── src/
│   ├── app/
│   │   ├── (dashboard)/
│   │   │   ├── page.tsx          # Обзор
│   │   │   ├── transactions/     # Транзакции
│   │   │   ├── analytics/        # Аналитика
│   │   │   └── categories/       # Категории
│   │   ├── api/export/           # Excel API
│   │   └── layout.tsx
│   ├── components/
│   │   ├── sidebar.tsx
│   │   ├── add-transaction-dialog.tsx
│   │   └── ui/                   # shadcn
│   └── lib/
│       ├── api.ts                # Data access layer
│       ├── format.ts             # UZS formatting
│       ├── supabase.ts           # Client
│       └── types.ts              # TypeScript types
├── bot/
│   └── src/
│       ├── index.ts              # Bot entry
│       ├── ai.ts                 # OpenAI service
│       └── db.ts                 # Supabase queries
└── supabase-schema.sql           # Database schema
```

## 🔮 Что бы я добавил за 3 дня

Бюджетирование по категориям — возможность установить лимит на каждую категорию расходов (например, маркетинг ≤ 5 млн/мес), с визуальным прогресс-баром и push-уведомлениями через Telegram-бота при приближении к лимиту. Мультипользовательский режим с ролями (бухгалтер вводит данные, директор видит аналитику). Интеграция с банковскими API для автоимпорта транзакций. Полноценный deploy с CI/CD.

## 📄 Лицензия

MIT
