import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

/**
 * Applies every migrations/NNNN_name.sql not applied yet, in order, each in its own transaction.
 * Applied migrations are recorded in d1_migrations, the same table the earlier Cloudflare D1 setup used,
 * so a database carried over from it is not migrated twice.
 */
export function migrate(db: DatabaseSync, dir: string): string[] {
  db.exec(
    "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)",
  );
  const done = new Set(db.prepare("SELECT name FROM d1_migrations").all().map((row) => String(row.name)));
  const pending = readdirSync(dir)
    .filter((name) => /^\d{4}_.+\.sql$/.test(name) && !done.has(name))
    .sort();

  for (const name of pending) {
    db.exec("BEGIN");
    try {
      db.exec(readFileSync(join(dir, name), "utf8"));
      db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(name);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw new Error(`Migration ${name} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return pending;
}
