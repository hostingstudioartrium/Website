import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { basicAuth } from "hono/basic-auth";
import { createApp } from "./app";
import { fileMediaStore } from "./node/file-media-store";
import { canPublishWithGit, gitPublisher } from "./node/git-publish";
import { githubPublisher } from "./node/github-publish";
import { publishQueue } from "./node/publish-queue";
import { migrate } from "./node/migrate";
import { openDatabase } from "./node/sqlite-database";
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
};

mkdirSync(config.dataDir, { recursive: true });
const { db, raw } = openDatabase(join(config.dataDir, "artrium.db"));
const applied = migrate(raw, config.migrationsDir);
if (applied.length > 0) console.log(`Applied migrations: ${applied.join(", ")}`);

// The admin opens online only with a password from the environment (ADMIN_USER, ADMIN_PASSWORD), checked by
// HTTP Basic Auth. With no password, or a short one, the admin stays closed outside local development.
const adminUser = process.env.ADMIN_USER || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "";
const adminProtected = adminPassword.length >= 12;
if (adminPassword && !adminProtected) console.warn("ADMIN_PASSWORD is shorter than 12 characters, so the admin stays closed.");

// Publishing (the admin's Publish button): sends the content to GitHub, and the host rebuilds the website from it.
// - Online, with GITHUB_TOKEN (fine-grained, "Contents: read and write" on this repository only) and GITHUB_REPO
//   (owner/name): commits through the GitHub API, and also publishes by itself PUBLISH_AUTO_DELAY seconds (default
//   120) after the last change in the admin.
// - Local development in a git checkout: commits data/ and pushes it with your own git login, on the button only.
// - Otherwise off: the button says publishing is not set up.
const githubToken = process.env.GITHUB_TOKEN || "";
const githubRepo = process.env.GITHUB_REPO || "";
const autoDelaySeconds = Number(process.env.PUBLISH_AUTO_DELAY || 120);
// Render tells every running server which commit it was built from; the admin uses it to see a publish go live.
const liveCommit = process.env.RENDER_GIT_COMMIT || null;
let publisher: PublishControl | null = null;
if (githubToken && githubRepo) {
  const github = githubPublisher({ token: githubToken, repo: githubRepo, branch: process.env.GITHUB_BRANCH || "main", raw, dataDir: config.dataDir });
  publisher = publishQueue("github", github, autoDelaySeconds > 0 ? autoDelaySeconds * 1000 : null, liveCommit);
} else if (config.environment === "development" && (await canPublishWithGit(config.dataDir))) {
  publisher = publishQueue("git", gitPublisher({ raw, dataDir: config.dataDir }), null, liveCommit);
}

const bindings: Bindings = {
  DB: db,
  MEDIA: fileMediaStore(join(config.dataDir, "media")),
  ENVIRONMENT: config.environment,
  ADMIN_PROTECTED: adminProtected,
  PUBLISH: publisher,
};

const api = createApp();
const site = new Hono();

if (adminProtected) {
  // One realm for the admin pages and the admin API, so the browser asks once and reuses the login for both.
  const adminGate = basicAuth({ username: adminUser, password: adminPassword, realm: "ARTRIUM Admin" });
  for (const path of ["/admin", "/admin/*", "/api/admin", "/api/admin/*"]) site.use(path, adminGate);
}

site.all("/api/*", (c) => api.fetch(c.req.raw, bindings));

// The admin is served in local development, or online once it is password protected.
if (config.environment === "development" || adminProtected) {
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
