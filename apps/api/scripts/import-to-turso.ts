// One-time copy of the content from the local SQLite file (data/artrium.db) into the Turso database.
// Run from apps/api with TURSO_DATABASE_URL and TURSO_AUTH_TOKEN set. It replaces the content already in Turso.
import { DatabaseSync } from "node:sqlite";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { InValue } from "@libsql/client";
import { createClient } from "@libsql/client";
import { migrate } from "../src/node/migrate";

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(process.argv[2] ?? join(here, "../../../data/artrium.db"));
const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error("Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) first.");

const local = new DatabaseSync(source, { readOnly: true });
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

// The table structure comes from the migrations, so create it on Turso first.
const applied = await migrate(client, join(here, "../migrations"));
console.log(`Migrations applied now: ${applied.length}`);

const tables = local
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'd1_migrations'")
  .all()
  .map((row) => String(row.name));

for (const table of tables) {
  const rows = local.prepare(`SELECT * FROM "${table}"`).all();
  const statements = [{ sql: `DELETE FROM "${table}"`, args: [] as InValue[] }];
  for (const row of rows) {
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    statements.push({
      sql: `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${placeholders})`,
      args: columns.map((c) => row[c] as InValue),
    });
  }
  await client.batch(statements, "write");
  console.log(`${table}: ${rows.length} rows`);
}

client.close();
local.close();
console.log("Import finished.");
