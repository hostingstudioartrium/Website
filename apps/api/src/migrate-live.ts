import { createClient } from "@libsql/client";
import { migrate } from "./node/migrate";

// Applies new migrations to the live database, run while the admin is built on Vercel (apps/admin/scripts/build-vercel.mjs).
// server.ts does the same each time it starts. Run from apps/api.
const url = process.env.TURSO_DATABASE_URL?.trim();
if (!url) throw new Error("TURSO_DATABASE_URL is not set.");
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() });
const applied = await migrate(client, "migrations");
console.log(applied.length > 0 ? `[database] applied: ${applied.join(", ")}` : "[database] up to date");
client.close();
