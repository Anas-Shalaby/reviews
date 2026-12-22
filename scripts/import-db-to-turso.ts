import { loadEnvConfig } from "@next/env";
import Database from "better-sqlite3";
import type { InStatement } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { getDbClient, queryOne } from "../src/lib/db";

loadEnvConfig(process.cwd());

const TABLES = [
  {
    name: "users",
    columns: [
      "id",
      "name",
      "email",
      "password_hash",
      "role",
      "is_active",
      "last_login",
      "created_at",
    ],
  },
  {
    name: "branches",
    columns: [
      "id",
      "code",
      "name_ar",
      "name_en",
      "city_ar",
      "city_en",
      "address_ar",
      "address_en",
      "phone",
      "is_active",
      "created_at",
      "updated_at",
    ],
  },
  {
    name: "feedback",
    columns: [
      "id",
      "branch_id",
      "overall",
      "speed",
      "staff",
      "availability",
      "cleanliness",
      "comment",
      "tags",
      "status",
      "source",
      "session_token",
      "customer_name",
      "customer_phone",
      "action_taken",
      "action_at",
      "action_by",
      "created_at",
    ],
  },
  { name: "settings", columns: ["key", "value"] },
] as const;

async function main() {
  if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error(
      "Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env.local before importing.",
    );
  }

  const sourcePath = path.resolve(
    process.env.SANA_IMPORT_FILE || "data/sana.db",
  );
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`SQLite source database not found: ${sourcePath}`);
  }

  const source = new Database(sourcePath, {
    readonly: true,
    fileMustExist: true,
  });
  try {
    const target = await getDbClient();
    const existingCounts = await Promise.all(
      TABLES.map(async ({ name }) => {
        const row = await queryOne<{ count: number }>(
          target,
          `SELECT COUNT(*) AS count FROM ${name}`,
        );
        return { table: name, count: row?.count ?? 0 };
      }),
    );
    if (existingCounts.some(({ count }) => count > 0)) {
      throw new Error(
        `Turso already contains application data (${existingCounts
          .filter(({ count }) => count > 0)
          .map(({ table, count }) => `${table}: ${count}`)
          .join(", ")}). Import stopped without changing it.`,
      );
    }

    const sourceRows = TABLES.map(({ name, columns }) => {
      const rows = source
        .prepare(`SELECT ${columns.join(", ")} FROM ${name}`)
        .all() as Record<string, string | number | null>[];
      return { name, columns, rows };
    });
    const counts = sourceRows.map(({ name, rows }) => ({
      table: name,
      count: rows.length,
    }));
    if (!sourceRows.some(({ name, rows }) => name === "branches" && rows.length)) {
      throw new Error("The source database has no branches; nothing was imported.");
    }

    const transaction = await target.transaction("write");
    let committed = false;
    try {
      for (const { name, columns, rows } of sourceRows) {
        const columnList = columns.join(", ");
        const placeholders = columns.map(() => "?").join(", ");
        const sql = `INSERT INTO ${name} (${columnList}) VALUES (${placeholders})`;

        for (let offset = 0; offset < rows.length; offset += 100) {
          const statements: InStatement[] = rows
            .slice(offset, offset + 100)
            .map((row) => ({
              sql,
              args: columns.map((column) => row[column]),
            }));
          if (statements.length) await transaction.batch(statements);
        }
      }

      await transaction.commit();
      committed = true;
    } finally {
      if (!committed) transaction.close();
    }

    console.log(
      `Imported ${counts.map(({ table, count }) => `${count} ${table}`).join(", ")}. Session records were not copied; users must sign in again.`,
    );
  } finally {
    source.close();
  }
}

main().catch((error: unknown) => {
  console.error("Turso import failed:", error);
  process.exitCode = 1;
});
