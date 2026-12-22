import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { createApp } from "./app";
import { b2MediaStore } from "./node/b2-media-store";
import { cloudinaryMediaStore } from "./node/cloudinary-media-store";
import { fileMediaStore } from "./node/file-media-store";
import { withStarterMedia } from "./node/starter-media";
import { adminAuth } from "./node/admin-auth";
import { ADMIN_COOKIE, isLocalRequest } from "./middleware/cloudflare-access";
import { deployHookPublisher } from "./node/deploy-hook";
import { liveSite } from "./node/live-site";
import { publishQueue } from "./node/publish-queue";
import { migrate } from "./node/migrate";
import { openDatabase } from "./node/turso-database";
import type { Bindings, PublishControl } from "./types";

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
  // Where the website lives when this server is only the admin panel (Render, with the website on Vercel).
  websiteUrl: process.env.WEBSITE_URL?.replace(/\/+$/, "") || null,
};

mkdirSync(config.dataDir, { recursive: true });
// The content database: Turso when TURSO_DATABASE_URL is set (online), otherwise a local file (development).
const { db, client } = openDatabase(
  process.env.TURSO_DATABASE_URL || `file:${join(config.dataDir, "artrium.db")}`,
  process.env.TURSO_AUTH_TOKEN,
);
const applied = await migrate(client, config.migrationsDir);
if (applied.length > 0) console.log(`Applied migrations: ${applied.join(", ")}`);

// The admin opens online only with a password from the environment (ADMIN_USER, ADMIN_PASSWORD), checked by
// HTTP Basic Auth. With no password, or a short one, the admin stays closed outside local development.
const adminUser = process.env.ADMIN_USER || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "";
const adminProtected = adminPassword.length >= 12;
// Sign-in for the admin: a session cookie after the user name and password are checked (see node/admin-auth.ts).
const adminSessions = adminProtected ? adminAuth({ username: adminUser, password: adminPassword }) : null;
if (adminPassword && !adminProtected) console.warn("ADMIN_PASSWORD is shorter than 12 characters, so the admin stays closed.");

// Photos and other uploads: in the Backblaze B2 bucket when B2_* is set (online), otherwise in data/media (development).
// Cloudinary when CLOUDINARY_* is set (the chosen host), else Cloudflare R2 when R2_* is set, else Backblaze B2 when
// B2_* is set, else the disk (development).
const uploads =
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
    ? cloudinaryMediaStore({
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        apiSecret: process.env.CLOUDINARY_API_SECRET,
      })
    : process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET
    ? b2MediaStore({
        endpoint: `${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: "auto",
        keyId: process.env.R2_ACCESS_KEY_ID,
        applicationKey: process.env.R2_SECRET_ACCESS_KEY,
        bucket: process.env.R2_BUCKET,
      })
    : process.env.B2_KEY_ID && process.env.B2_APPLICATION_KEY && process.env.B2_BUCKET && process.env.B2_ENDPOINT
    ? b2MediaStore({
        endpoint: process.env.B2_ENDPOINT,
        keyId: process.env.B2_KEY_ID,
        applicationKey: process.env.B2_APPLICATION_KEY,
        bucket: process.env.B2_BUCKET,
      })
    : fileMediaStore(join(config.dataDir, "media"));
// The gallery's first photos ship with the website's code.
const media = withStarterMedia(uploads, fileMediaStore(join(repoRoot, "apps/website/public/gallery-photos")));

// Publishing (the admin's Publish button): asks the website host to rebuild, through a deploy hook (DEPLOY_HOOK_URL,
// a Vercel deploy hook). The content is already in the database, so nothing is committed. With PUBLISH_AUTO_DELAY
// seconds (default 120) the rebuild also starts by itself after the last change in the admin. Empty means off.
const deployHookUrl = process.env.DEPLOY_HOOK_URL || "";
const autoDelaySeconds = Number(process.env.PUBLISH_AUTO_DELAY || 120);
const live = config.websiteUrl ? liveSite(config.websiteUrl) : null;
let publisher: PublishControl | null = null;
if (deployHookUrl) {
  publisher = publishQueue("deploy", deployHookPublisher({ url: deployHookUrl, db, media, live }), autoDelaySeconds > 0 ? autoDelaySeconds * 1000 : null, async () => live?.builtAt() ?? null);
}

const bindings: Bindings = {
  DB: db,
  MEDIA: media,
  ENVIRONMENT: config.environment,
  ADMIN_PROTECTED: adminProtected,
  ADMIN_SIGNED_IN: (token) => adminSessions?.isSignedIn(token) ?? false,
  PUBLISH: publisher,
};

const api = createApp();
const site = new Hono();


// Admin sign-in. The cookie is HttpOnly, so page scripts cannot read it, and SameSite=Strict, so other sites cannot send it.
site.get("/api/admin/session", (c) => {
  const local = isLocalRequest(c.req.url, config.environment);
  return c.json({ signedIn: local || (adminSessions?.isSignedIn(getCookie(c, ADMIN_COOKIE)) ?? false), protected: adminProtected });
});

site.post("/api/admin/login", async (c) => {
  if (!adminSessions) return c.json({ error: { code: "ADMIN_NOT_CONFIGURED", message: "The admin is closed: set ADMIN_PASSWORD on the server." } }, 503);
  const body = (await c.req.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const username = typeof body?.username === "string" ? body.username.slice(0, 200) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  // Render adds the visitor's address as the last entry of X-Forwarded-For, so the last one is the one to count.
  const ip = c.req.header("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";

  const result = adminSessions.login(ip, username, password);
  if (result.ok) {
    setCookie(c, ADMIN_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "Strict",
      path: "/",
      maxAge: 8 * 60 * 60,
      secure: config.environment === "production",
    });
    return c.json({ signedIn: true });
  }
  if (result.reason === "locked") {
    c.header("Retry-After", String(result.retryAfterSeconds));
    return c.json({ error: { code: "TOO_MANY_ATTEMPTS", message: "Too many wrong passwords. Wait a few minutes and try again." } }, 429);
  }
  return c.json({ error: { code: "INVALID_LOGIN", message: "Wrong user name or password." } }, 401);
});

site.post("/api/admin/logout", (c) => {
  adminSessions?.logout(getCookie(c, ADMIN_COOKIE));
  setCookie(c, ADMIN_COOKIE, "", { httpOnly: true, sameSite: "Strict", path: "/", maxAge: 0, secure: config.environment === "production" });
  return c.json({ signedIn: false });
});

site.all("/api/*", (c) => api.fetch(c.req.raw, bindings));

// The admin is served in local development, or online once it is password protected.
if (config.environment === "development" || adminProtected) {
  site.get("/admin", (c) => c.redirect("/admin/"));
  site.use("/admin/*", serveStatic({ root: config.adminDir, rewriteRequestPath: (path) => path.replace(/^\/admin/, "") }));
  // The admin is a single-page app: every other /admin path is one of its own routes.
  site.get("/admin/*", async (c) => c.html(await readFile(join(config.adminDir, "index.html"), "utf8")));
}

// Admin panel only: the website is on another host, so every other address is sent there, path included.
// 302 (not permanent): browsers would remember a 301 for good, and the website's address will change to the domain.
const websiteUrl = config.websiteUrl;
if (websiteUrl) {
  site.all("*", (c) => {
    const url = new URL(c.req.url);
    // The admin's own address (admin.<domain>) opens the admin, not the website.
    if (url.pathname === "/" && url.hostname.startsWith("admin.")) return c.redirect("/admin/", 302);
    return c.redirect(`${websiteUrl}${url.pathname}${url.search}`, 302);
  });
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

// A restart or Render falling asleep forgets a waiting automatic publish. So on every start: content saved after the live
// website was built still has to be published.
async function resumePublish() {
  const builtAt = await live?.builtAt();
  if (!builtAt || !publisher) return;
  const row = await db
    .prepare("SELECT MAX(at) AS at FROM (SELECT MAX(updated_at) AS at FROM page_sections UNION ALL SELECT MAX(updated_at) AS at FROM content_entries)")
    .first<{ at: string | null }>();
  if (row?.at && Date.parse(row.at) > Date.parse(builtAt)) publisher.changed();
}
resumePublish().catch((error: unknown) => console.error("Could not check for unpublished changes", error));

const shutdown = () => {
  server.close();
  client.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
