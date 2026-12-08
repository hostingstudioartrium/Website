import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Database, Statement } from "../types";

function toSqlValue(value: unknown): SQLInputValue {
  if (value === undefined) return null;
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "bigint") return value;
  if (value instanceof Uint8Array) return value;
  throw new TypeError(`Cannot bind a ${typeof value} to an SQL statement.`);
}

/** Rows come back as null-prototype objects; give them a plain prototype like any other object. */
const plain = <T>(row: unknown): T => ({ ...(row as object) }) as T;

function statement(db: DatabaseSync, sql: string, values: SQLInputValue[]): Statement {
  return {
    bind: (...next) => statement(db, sql, next.map(toSqlValue)),
    all: async <T>() => ({ results: db.prepare(sql).all(...values).map((row) => plain<T>(row)) }),
    first: async <T>() => {
      const row = db.prepare(sql).get(...values);
      return row === undefined ? null : plain<T>(row);
    },
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
  };
}

/** The content database: one SQLite file, opened with Node's built-in driver. */
export function openDatabase(file: string): { db: Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(file);
  raw.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  return { db: { prepare: (sql) => statement(raw, sql, []) }, raw };
}
