import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { openDatabase } from "./node/turso-database";
import { contentRoutes } from "./routes/content";
import type { AppEnv } from "./types";

// A small server with nothing but the public content, read straight from the database. The website's build starts it on
// the build machine (apps/website/scripts/build.mjs) when TURSO_DATABASE_URL is set there (Vercel), so building the
// website does not need the admin server (Render), which can be asleep or over its free limit.
// It only reads: no migrations, no admin, no uploads. A read-only database token is enough.
const url = process.env.TURSO_DATABASE_URL?.trim();
if (!url) throw new Error("TURSO_DATABASE_URL is not set.");
const { db } = openDatabase(url, process.env.TURSO_AUTH_TOKEN?.trim());

const app = new Hono<AppEnv>();
app.onError(errorHandler);
app.notFound(notFoundHandler);
app.route("/api/content", contentRoutes);

// 127.0.0.1: only this machine can reach it.
serve({ fetch: (request) => app.fetch(request, { DB: db }), port: Number(process.env.PORT || 8791), hostname: "127.0.0.1" });
