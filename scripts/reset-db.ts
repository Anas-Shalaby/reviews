import fs from 'node:fs';
import path from 'node:path';

async function main() {
  const dir = process.env.SANA_DATA_DIR || path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });

  for (const suffix of ['', '-wal', '-shm']) {
    const file = path.join(dir, `sana.db${suffix}`);
    if (fs.existsSync(file)) fs.rmSync(file);
  }

  const { getDb } = await import('../src/lib/db');
  const db = getDb();

  const count = (table: string) =>
    (db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number }).c;

  console.log(
    `Database reset complete: ${count('branches')} branches, ${count('users')} users, ${count('feedback')} feedback records.`,
  );
  db.close();
}

main().catch((err) => {
  console.error('Database reset failed:', err);
  process.exit(1);
});
