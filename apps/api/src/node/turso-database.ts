import { createClient, type Client, type InValue } from "@libsql/client";
import type { Database, Statement } from "../types";

function toValue(value: unknown): InValue {
  if (value === undefined) return null;
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "bigint") return value;
  if (value instanceof Uint8Array) return value;
  throw new TypeError(`Cannot bind a ${typeof value} to an SQL statement.`);
}

/** Rows come back with column names and also numbered positions ("0", "1", ...): keep only the names. */
function plainRow<T>(row: Record<string, unknown>): T {
  const named: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (!/^\d+$/.test(key)) named[key] = value;
  }
  return named as T;
}

function statement(client: Client, sql: string, args: InValue[]): Statement {
  return {
    bind: (...next) => statement(client, sql, next.map(toValue)),
    all: async <T>() => {
      const result = await client.execute({ sql, args });
      return { results: result.rows.map((row) => plainRow<T>(row)) };
    },
    first: async <T>() => {
      const result = await client.execute({ sql, args });
      const row = result.rows[0];
      return row === undefined ? null : plainRow<T>(row);
    },
    run: async () => {
      const result = await client.execute({ sql, args });
      return { meta: { changes: Number(result.rowsAffected) } };
    },
  };
}

/**
 * Opens the content database through libSQL. `url` is either a Turso address (libsql://...) with an auth token,
 * or a local file (file:data/artrium.db) for development.
 */
export function openDatabase(url: string, authToken?: string): { db: Database; client: Client } {
  const client = createClient({ url, authToken });
  return { db: { prepare: (sql) => statement(client, sql, []) }, client };
}
