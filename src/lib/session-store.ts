import { createClient, type Client } from "@libsql/client";
import { getDb } from "./db";

type SessionRecord = {
  userId: number;
  expiresAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __sanaSessionClient: Client | undefined;
  // eslint-disable-next-line no-var
  var __sanaSessionSchemaReady: Promise<void> | undefined;
}

function getRemoteClient(): Client | null {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url && !authToken) {
    if (process.env.VERCEL === "1") {
      throw new Error(
        "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be configured on Vercel.",
      );
    }
    return null;
  }

  if (!url || !authToken) {
    throw new Error(
      "Both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required.",
    );
  }

  globalThis.__sanaSessionClient ??= createClient({ url, authToken });
  return globalThis.__sanaSessionClient;
}

async function ensureRemoteSchema(client: Client): Promise<void> {
  globalThis.__sanaSessionSchemaReady ??= (async () => {
    await client.execute(
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    );
    await client.execute(
      "CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)",
    );
  })();

  try {
    await globalThis.__sanaSessionSchemaReady;
  } catch (error) {
    globalThis.__sanaSessionSchemaReady = undefined;
    throw error;
  }
}

export async function insertSession(
  tokenHash: string,
  userId: number,
  expiresAt: string,
  createdAt: string,
): Promise<void> {
  const client = getRemoteClient();
  if (client) {
    await ensureRemoteSchema(client);
    await client.execute({
      sql: "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      args: [tokenHash, userId, expiresAt, createdAt],
    });
    await client.execute({
      sql: "DELETE FROM sessions WHERE expires_at < ?",
      args: [createdAt],
    });
    return;
  }

  const db = getDb();
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  ).run(tokenHash, userId, expiresAt, createdAt);
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(createdAt);
}

export async function deleteSession(tokenHash: string): Promise<void> {
  const client = getRemoteClient();
  if (client) {
    await ensureRemoteSchema(client);
    await client.execute({
      sql: "DELETE FROM sessions WHERE token_hash = ?",
      args: [tokenHash],
    });
    return;
  }

  getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export async function findSession(
  tokenHash: string,
): Promise<SessionRecord | null> {
  const client = getRemoteClient();
  let record: SessionRecord | undefined;

  if (client) {
    await ensureRemoteSchema(client);
    const result = await client.execute({
      sql: "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
      args: [tokenHash],
    });
    const row = result.rows[0];
    if (row) {
      record = {
        userId: Number(row.user_id),
        expiresAt: String(row.expires_at),
      };
    }
  } else {
    record = getDb()
      .prepare(
        "SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE token_hash = ?",
      )
      .get(tokenHash) as SessionRecord | undefined;
  }

  if (!record) return null;
  const expiry = new Date(record.expiresAt).getTime();
  if (!Number.isFinite(expiry) || expiry < Date.now()) {
    await deleteSession(tokenHash);
    return null;
  }
  return record;
}
