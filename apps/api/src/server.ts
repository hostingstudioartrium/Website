import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { createApp } from "./app";
import { fileMediaStore } from "./node/file-media-store";
import { migrate } from "./node/migrate";
import { openDatabase } from "./node/sqlite-database";
import type { Bindings } from "./types";

// One Node process serves the whole site: the API at /api, the admin at /admin and the website at /.
// This file runs from apps/api/src (development) or apps/api/dist (the built bundle): both are two levels
// below the repository root, so the default paths work from either. Every path can be overridden.
const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");
const fromEnv = (name: string, fallback: string) => resolve(process.env[name] || fallback);

const config = {
  port: Number(process.env.PORT || 8787),
  environment: process.env.ENVIRONMENT || "development",
  dataDir: fromEnv("DATA_DIR", join(repoRoot, "data")),
  migrationsDir: fromEnv("MIGRATIONS_DIR", join(here, "../migrations")),
  websiteDir: fromEnv("WEBSITE_DIR", join(repoRoot, "apps/website/out")),
  adminDir: fromEnv("ADMIN_DIR", join(repoRoot, "apps/admin/dist")),
};

mkdirSync(config.dataDir, { recursive: true });
const { db, raw } = openDatabase(join(config.dataDir, "artrium.db"));
const applied = migrate(raw, config.migrationsDir);
if (applied.length > 0) console.log(`Applied migrations: ${applied.join(", ")}`);

const bindings: Bindings = {
  DB: db,
  MEDIA: fileMediaStore(join(config.dataDir, "media")),
  ENVIRONMENT: config.environment,
};

const api = createApp();
const site = new Hono();

site.all("/api/*", (c) => api.fetch(c.req.raw, bindings));

// The admin is only served in development for now: its API refuses every request that is not local development.
// Before the admin goes online, it needs protecting (server basic auth or Cloudflare Access).
if (config.environment === "development") {
  site.get("/admin", (c) => c.redirect("/admin/"));
  site.use("/admin/*", serveStatic({ root: config.adminDir, rewriteRequestPath: (path) => path.replace(/^\/admin/, "") }));
  // The admin is a single-page app: every other /admin path is one of its own routes.
  site.get("/admin/*", async (c) => c.html(await readFile(join(config.adminDir, "index.html"), "utf8")));
}

// Next.js build files have content hashes in their names, so they can be cached for good.
site.use("/_next/static/*", async (c, next) => {
  await next();
  if (c.res.ok) c.header("Cache-Control", "public, max-age=31536000, immutable");
});
// Next.js asks for page data as /what-we-create/__next.what-we-create.__PAGE__.txt but exports it as
// /what-we-create/__next.what-we-create/__PAGE__.txt: the dots between route segments are folders on disk.
const prefetchFile = (path: string) => {
  const match = /^(.*\/)__next\.(.+)\.txt$/.exec(path);
  if (!match || existsSync(join(config.websiteDir, path))) return path;
  return `${match[1]}__next.${match[2]!.replaceAll(".", "/")}.txt`;
};
site.use("/*", serveStatic({ root: config.websiteDir, rewriteRequestPath: prefetchFile }));

site.notFound(async (c) => {
  try {
    return c.html(await readFile(join(config.websiteDir, "404.html"), "utf8"), 404);
  } catch {
    return c.text("Not found", 404);
  }
});

const server = serve({ fetch: site.fetch, port: config.port }, (info) => {
  console.log(`ARTRIUM (${config.environment}) on http://localhost:${info.port}  data: ${config.dataDir}`);
});

const shutdown = () => {
  server.close();
  raw.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
