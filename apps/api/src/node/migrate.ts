import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Client } from "@libsql/client";

/**
 * Applies every migrations/NNNN_name.sql not applied yet, in order, each in its own transaction.
 * Applied migrations are recorded in d1_migrations, the same table the earlier Cloudflare D1 setup used,
 * so a database carried over from it is not migrated twice.
 */
export async function migrate(client: Client, dir: string): Promise<string[]> {
  await client.execute(
    "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)",
  );
  const done = new Set((await client.execute("SELECT name FROM d1_migrations")).rows.map((row) => String(row.name)));
  const pending = readdirSync(dir)
    .filter((name) => /^\d{4}_.+\.sql$/.test(name) && !done.has(name))
    .sort();

  for (const name of pending) {
    const tx = await client.transaction("write");
    try {
      await tx.executeMultiple(readFileSync(join(dir, name), "utf8"));
      await tx.execute({ sql: "INSERT INTO d1_migrations (name) VALUES (?)", args: [name] });
      await tx.commit();
    } catch (error) {
      await tx.rollback();
      throw new Error(`Migration ${name} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return pending;
}
