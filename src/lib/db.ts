import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { seedDatabase } from "./seed";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  city_ar TEXT NOT NULL DEFAULT '',
  city_en TEXT NOT NULL DEFAULT '',
  address_ar TEXT NOT NULL DEFAULT '',
  address_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  branch_id INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  overall INTEGER NOT NULL CHECK (overall BETWEEN 1 AND 5),
  speed INTEGER NOT NULL CHECK (speed BETWEEN 1 AND 5),
  staff INTEGER NOT NULL CHECK (staff BETWEEN 1 AND 5),
  availability INTEGER NOT NULL CHECK (availability BETWEEN 1 AND 5),
  cleanliness INTEGER NOT NULL CHECK (cleanliness BETWEEN 1 AND 5),
  comment TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewed','resolved','flagged')),
  source TEXT NOT NULL DEFAULT 'kiosk',
  session_token TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  action_taken TEXT,
  action_at TEXT,
  action_by TEXT,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_feedback_session ON feedback(session_token) WHERE session_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_branch ON feedback(branch_id);
CREATE INDEX IF NOT EXISTS idx_feedback_overall ON feedback(overall);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_branch_created ON feedback(branch_id, created_at);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','viewer')),
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

/**
 * Additive migrations for databases created before newer feedback columns existed.
 * Safe to run on every start (idempotent).
 */
function ensureFeedbackColumns(db: DB) {
  const cols = new Set(
    (db.prepare("PRAGMA table_info(feedback)").all() as { name: string }[]).map(
      (c) => c.name,
    ),
  );
  const additions: [string, string][] = [
    ["customer_name", "TEXT"],
    ["customer_phone", "TEXT"],
    ["action_taken", "TEXT"],
    ["action_at", "TEXT"],
    ["action_by", "TEXT"],
  ];
  for (const [name, type] of additions) {
    if (!cols.has(name))
      db.exec(`ALTER TABLE feedback ADD COLUMN ${name} ${type}`);
  }
}

type DB = Database.Database;

declare global {
  // eslint-disable-next-line no-var
  var __sanaDb: DB | undefined;
}

export function getDb(): DB {
  if (globalThis.__sanaDb) return globalThis.__sanaDb;

  const dir = process.env.SANA_DATA_DIR || "/tmp/sana-data";

  fs.mkdirSync(dir, { recursive: true });

  const file = path.join(dir, "HMR.db");

  const db = new Database(file);

  db.pragma("journal_mode = DELETE");
  db.pragma("foreign_keys = ON");
  db.pragma("synchronous = NORMAL");

  db.exec(SCHEMA);
  ensureFeedbackColumns(db);

  const branchCount = (
    db.prepare("SELECT COUNT(*) AS c FROM branches").get() as { c: number }
  ).c;

  if (branchCount === 0) {
    const run = db.transaction(() => seedDatabase(db));
    run();
  }

  globalThis.__sanaDb = db;
  return db;
}
