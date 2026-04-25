-- ============================================
-- FinFlow — Database Schema v2
-- Business Finance Manager for Uzbekistan SMB
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Categories Table
-- ============================================
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon TEXT DEFAULT '📁',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- Transactions Table
-- ============================================
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  note TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  telegram_user TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_date ON transactions(date DESC);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_category_id ON transactions(category_id);

-- ============================================
-- Default Categories for Uzbekistan SMB
-- ============================================
INSERT INTO categories (name, type, icon, is_default) VALUES
  -- Income
  ('Продажи',          'income',  '💰', true),
  ('Услуги',           'income',  '🛠️', true),
  ('Инвестиции',       'income',  '📈', true),
  ('Возврат',          'income',  '🔄', true),
  ('Прочий доход',     'income',  '💵', true),
  -- Expense
  ('Аренда',           'expense', '🏢', true),
  ('Зарплата',         'expense', '👥', true),
  ('Закупки/Сырьё',    'expense', '📦', true),
  ('Логистика',        'expense', '🚛', true),
  ('Маркетинг',        'expense', '📣', true),
  ('Коммуналка',       'expense', '💡', true),
  ('Связь/Интернет',   'expense', '📱', true),
  ('Налоги',           'expense', '🏛️', true),
  ('Офис и канц.',     'expense', '🖊️', true),
  ('Транспорт',        'expense', '🚗', true),
  ('Питание',          'expense', '🍽️', true),
  ('Подписки/Софт',    'expense', '💻', true),
  ('Прочий расход',    'expense', '📋', true);
