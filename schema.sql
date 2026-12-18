-- Haramaya Half Life RSVP — D1 schema

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  id_norm TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  dept TEXT,
  year TEXT,
  campus TEXT
);

CREATE TABLE IF NOT EXISTS accounts (
  telegram_id INTEGER PRIMARY KEY,
  telegram_username TEXT,
  telegram_name TEXT,
  student_id TEXT UNIQUE,
  student_id_norm TEXT UNIQUE,
  full_name TEXT NOT NULL,
  dept TEXT,
  section TEXT,
  year TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT,
  starts_at TEXT NOT NULL,
  venue TEXT,
  capacity INTEGER,
  status TEXT NOT NULL DEFAULT 'open'
);

CREATE TABLE IF NOT EXISTS rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  telegram_id INTEGER NOT NULL REFERENCES accounts(telegram_id),
  status TEXT NOT NULL CHECK (status IN ('yes', 'no')),
  plus_ones INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  confirmation_token TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (event_id, telegram_id)
);

CREATE TABLE IF NOT EXISTS appeals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_id INTEGER NOT NULL,
  telegram_username TEXT,
  telegram_name TEXT,
  student_id TEXT NOT NULL,
  student_id_norm TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS share_cards (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appeals_open
  ON appeals (telegram_id, student_id_norm)
  WHERE status = 'pending';

INSERT OR IGNORE INTO events (slug, title, subtitle, starts_at, venue, capacity, status)
VALUES (
  'half-life-2026',
  'Half Life',
  'Joint Half Life Event',
  '2026-12-27T19:00:00+03:00',
  'Haramaya University · Main Campus Hall',
  400,
  'open'
);
