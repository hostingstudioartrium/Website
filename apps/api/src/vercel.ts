import { getRequestListener } from "@hono/node-server";
import { Hono } from "hono";
import { createApp } from "./app";
import { adminAuth } from "./node/admin-auth";
import { cloudinaryMediaStore } from "./node/cloudinary-media-store";
import { deployHookPublisher } from "./node/deploy-hook";
import { liveSite } from "./node/live-site";
import { publishQueue } from "./node/publish-queue";
import { openDatabase } from "./node/turso-database";
import { adminSessionRoutes } from "./routes/admin-session";
import type { Bindings } from "./types";

// The API as one Vercel function, for the admin's own Vercel project (built by apps/admin/scripts/build-vercel.mjs, which
// also applies the migrations and serves the admin and the starter photos as static files). It always uses the live
// content: Turso and Cloudinary. server.ts is the same API as a normal server.
//
// Vercel can run several copies of this function and stops them when they are idle, so nothing may wait in memory:
// automatic publishing is off here (the Publish button works), and uploads over 4 MB go straight from the browser to
// Cloudinary, because Vercel refuses bigger requests.
const ENVIRONMENT = "production";
const MIN_PASSWORD_LENGTH = 12;

function setting(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

const { db } = openDatabase(setting("TURSO_DATABASE_URL"), setting("TURSO_AUTH_TOKEN"));
const media = cloudinaryMediaStore({
  cloudName: setting("CLOUDINARY_CLOUD_NAME"),
  apiKey: setting("CLOUDINARY_API_KEY"),
  apiSecret: setting("CLOUDINARY_API_SECRET"),
});
const live = liveSite(setting("WEBSITE_URL").replace(/\/+$/, ""));

const password = setting("ADMIN_PASSWORD");
const sessions = password.length >= MIN_PASSWORD_LENGTH ? adminAuth({ username: setting("ADMIN_USER"), password }) : null;

const bindings: Bindings = {
  DB: db,
  MEDIA: media,
  ENVIRONMENT,
  ADMIN_PROTECTED: sessions !== null,
  ADMIN_SIGNED_IN: (token) => sessions?.isSignedIn(token) ?? false,
  PUBLISH: publishQueue("deploy", deployHookPublisher({ url: setting("DEPLOY_HOOK_URL"), db, media, live }), null, live.builtAt),
};

const api = createApp();
const site = new Hono();
site.route("/api/admin", adminSessionRoutes(sessions, ENVIRONMENT));
site.all("*", (c) => api.fetch(c.req.raw, bindings));

export default getRequestListener(site.fetch);
