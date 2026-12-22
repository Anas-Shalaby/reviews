import { createClient, type Client, type InArgs } from "@libsql/client";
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

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be configured on Vercel.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export class DatabaseNotMigratedError extends Error {
  constructor() {
    super("The shared database has no application data. Run the Turso import script.");
    this.name = "DatabaseNotMigratedError";
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __sanaDbClient: Client | undefined;
  // eslint-disable-next-line no-var
  var __sanaDbSchemaReady: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __sanaDbReady: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __sanaDbRemote: boolean | undefined;
}

function createDbClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url || authToken) {
    if (!url || !authToken) throw new DatabaseNotConfiguredError();
    globalThis.__sanaDbRemote = true;
    return createClient({ url, authToken, intMode: "number" });
  }

  if (process.env.VERCEL === "1") throw new DatabaseNotConfiguredError();

  const dir = process.env.SANA_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  globalThis.__sanaDbRemote = false;
  return createClient({
    url: `file:${path.join(dir, "sana.db")}`,
    intMode: "number",
  });
}

async function ensureFeedbackColumns(db: Client): Promise<void> {
  const columns = new Set(
    (await queryAll<{ name: string }>(db, "PRAGMA table_info(feedback)")).map(
      (column) => column.name,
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
    if (!columns.has(name)) {
      await db.execute(`ALTER TABLE feedback ADD COLUMN ${name} ${type}`);
    }
  }
}

export async function getDbClient(): Promise<Client> {
  globalThis.__sanaDbClient ??= createDbClient();
  const db = globalThis.__sanaDbClient;

  globalThis.__sanaDbSchemaReady ??= (async () => {
    await db.executeMultiple(SCHEMA);
    await ensureFeedbackColumns(db);
  })();

  try {
    await globalThis.__sanaDbSchemaReady;
  } catch (error) {
    globalThis.__sanaDbSchemaReady = undefined;
    throw error;
  }

  return db;
}

export async function getDb(): Promise<Client> {
  const db = await getDbClient();

  globalThis.__sanaDbReady ??= (async () => {
    const [branchCount, userCount] = await Promise.all([
      queryOne<{ count: number }>(db, "SELECT COUNT(*) AS count FROM branches"),
      queryOne<{ count: number }>(db, "SELECT COUNT(*) AS count FROM users"),
    ]);
    if (branchCount?.count && userCount?.count) return;

    if (globalThis.__sanaDbRemote) throw new DatabaseNotMigratedError();
    if (branchCount?.count || userCount?.count) {
      throw new Error("The local application database is only partially initialized.");
    }
    await seedDatabase(db);
  })();

  try {
    await globalThis.__sanaDbReady;
  } catch (error) {
    globalThis.__sanaDbReady = undefined;
    throw error;
  }

  return db;
}

export async function queryAll<T>(
  db: Pick<Client, "execute">,
  sql: string,
  args: InArgs = [],
): Promise<T[]> {
  const result = await db.execute({ sql, args });
  return result.rows as T[];
}

export async function queryOne<T>(
  db: Pick<Client, "execute">,
  sql: string,
  args: InArgs = [],
): Promise<T | undefined> {
  return (await queryAll<T>(db, sql, args))[0];
}
