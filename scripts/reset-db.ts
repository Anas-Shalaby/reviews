import fs from 'node:fs';
import path from 'node:path';

async function main() {
  if (process.env.TURSO_DATABASE_URL || process.env.TURSO_AUTH_TOKEN) {
    throw new Error('db:reset is local-only; remove Turso environment variables first.');
  }

  const dir = process.env.SANA_DATA_DIR || path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });

  for (const suffix of ['', '-wal', '-shm']) {
    const file = path.join(dir, `sana.db${suffix}`);
    if (fs.existsSync(file)) fs.rmSync(file);
  }

  const { getDb, queryOne } = await import('../src/lib/db');
  const db = await getDb();

  const count = async (table: string) =>
    (await queryOne<{ c: number }>(db, `SELECT COUNT(*) AS c FROM ${table}`))?.c ?? 0;

  console.log(
    `Database reset complete: ${await count('branches')} branches, ${await count('users')} users, ${await count('feedback')} feedback records.`,
  );
  db.close();
}

main().catch((err) => {
  console.error('Database reset failed:', err);
  process.exit(1);
});
