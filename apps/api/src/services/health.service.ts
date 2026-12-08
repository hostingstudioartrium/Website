import { healthResponseSchema, type HealthResponse } from "@artrium/shared";
import type { Database } from "../types";

export function getHealth(environment: string): HealthResponse {
  return healthResponseSchema.parse({
    status: "ok",
    service: "artrium-api",
    environment,
    timestamp: new Date().toISOString(),
  });
}

export type DatabaseHealth = { status: "ok" } | { status: "error"; message: string };

export async function checkDatabase(db: Database): Promise<DatabaseHealth> {
  try {
    const row = await db
      .prepare("SELECT value FROM app_meta WHERE key = ?")
      .bind("schema_version")
      .first<{ value: string }>();

    return row ? { status: "ok" } : { status: "error", message: "schema_version missing; run pnpm db:migrate:local" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database error";
    return { status: "error", message };
  }
}
