import { getDb, queryOne } from "./db";

type SessionRecord = {
  userId: number;
  expiresAt: string;
};

export async function insertSession(
  tokenHash: string,
  userId: number,
  expiresAt: string,
  createdAt: string,
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    args: [tokenHash, userId, expiresAt, createdAt],
  });
  await db.execute({
    sql: "DELETE FROM sessions WHERE expires_at < ?",
    args: [createdAt],
  });
}

export async function deleteSession(tokenHash: string): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "DELETE FROM sessions WHERE token_hash = ?",
    args: [tokenHash],
  });
}

export async function findSession(
  tokenHash: string,
): Promise<SessionRecord | null> {
  const db = await getDb();
  const record = await queryOne<SessionRecord>(
    db,
    "SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE token_hash = ?",
    [tokenHash],
  );
  if (!record) return null;

  const expiry = new Date(record.expiresAt).getTime();
  if (!Number.isFinite(expiry) || expiry < Date.now()) {
    await deleteSession(tokenHash);
    return null;
  }
  return record;
}
