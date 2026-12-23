import {
  collectionSchema,
  contentListSchema,
  directUploadResponseSchema,
  googleFontsResponseSchema,
  mediaSchema,
  publishStatusSchema,
  sectionWriteSchema,
  type PublishStatus,
} from "@artrium/shared";
import { Hono } from "hono";
import { AppError } from "../errors";
import { listGoogleFonts } from "../services/fonts.service";
import { requireAdmin } from "../middleware/cloudflare-access";
import { getAllSections, saveSection } from "../services/section.service";
import { listAllMedia, startDirectUpload, uploadMedia } from "../services/media.service";
import {
  createEntry,
  listCollection,
  removeCollectionEntry,
  updateCollectionEntry,
} from "../services/content.service";
import type { AppEnv } from "../types";

// Every route here is an admin route: it sees drafts and can change content.
export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", requireAdmin);

// Every successful change (save, delete) starts the wait before an automatic publish, where that is on. An upload alone
// changes nothing on the website: it counts once the form that uses it is saved.
adminRoutes.use("*", async (c, next) => {
  await next();
  if (c.req.method !== "GET" && c.res.ok && !/\/(publish|media|media\/direct)$/.test(c.req.path)) c.env.PUBLISH?.changed();
});

function parseCollection(value: string) {
  const parsed = collectionSchema.safeParse(value);
  if (!parsed.success) throw new AppError(404, "NOT_FOUND", "Unknown collection.");
  return parsed.data;
}

async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => {
    throw new AppError(400, "INVALID_JSON", "Request body must be JSON.");
  });
}

adminRoutes.get("/content/:collection", async (c) => {
  const collection = parseCollection(c.req.param("collection"));
  const items = await listCollection(c.env.DB, collection, { publishedOnly: false });
  return c.json(contentListSchema.parse({ items }));
});

adminRoutes.post("/content/:collection", async (c) => {
  const collection = parseCollection(c.req.param("collection"));
  const entry = await createEntry(c.env.DB, collection, await readJson(c.req.raw));
  return c.json(entry, 201);
});

adminRoutes.put("/content/:collection/:id", async (c) => {
  const collection = parseCollection(c.req.param("collection"));
  const entry = await updateCollectionEntry(c.env.DB, collection, c.req.param("id"), await readJson(c.req.raw));
  return c.json(entry);
});

adminRoutes.delete("/content/:collection/:id", async (c) => {
  const collection = parseCollection(c.req.param("collection"));
  await removeCollectionEntry(c.env.DB, collection, c.req.param("id"));
  return c.body(null, 204);
});

// Sections: every editable block of every page, with its current data.
adminRoutes.get("/sections", async (c) => {
  return c.json({ sections: await getAllSections(c.env.DB) });
});

adminRoutes.put("/sections/:key", async (c) => {
  const body = sectionWriteSchema.parse(await readJson(c.req.raw));
  const saved = await saveSection(c.env.DB, c.req.param("key"), body);
  return c.json(saved);
});

// Publish: asks the website host to rebuild the live website from the saved content (see node/publish-queue.ts).
const publishOff: PublishStatus = {
  mode: "off",
  auto: false,
  autoDelaySeconds: 0,
  dueAt: null,
  running: false,
  last: null,
  lastError: null,
  liveBuiltAt: null,
};

adminRoutes.get("/publish", async (c) => c.json(publishStatusSchema.parse((await c.env.PUBLISH?.status()) ?? publishOff)));

adminRoutes.post("/publish", async (c) => {
  if (!c.env.PUBLISH) {
    throw new AppError(
      503,
      "PUBLISH_NOT_CONFIGURED",
      "Publishing is not set up on this server: set DEPLOY_HOOK_URL in the host's environment settings.",
    );
  }
  await c.env.PUBLISH.publishNow();
  // The whole status, not only the result: on Vercel the next status request can reach a copy that knows nothing of this publish.
  return c.json(publishStatusSchema.parse(await c.env.PUBLISH.status()));
});

adminRoutes.get("/media", async (c) => {
  const items = await listAllMedia(c.env.DB);
  return c.json({ items: items.map((item) => mediaSchema.parse(item)) });
});

adminRoutes.post("/media", async (c) => {
  const formData = await c.req.formData().catch(() => {
    throw new AppError(400, "VALIDATION_ERROR", "Send a multipart form with a \"file\" field.");
  });
  const media = await uploadMedia(c.env, formData);
  return c.json(mediaSchema.parse(media), 201);
});

// Big files go straight from the browser to the photo storage: this only checks the file and signs the upload.
adminRoutes.post("/media/direct", async (c) => {
  return c.json(directUploadResponseSchema.parse(await startDirectUpload(c.env, await readJson(c.req.raw))));
});

// Every font on Google Fonts, for the font pickers in the admin (see services/fonts.service.ts).
adminRoutes.get("/fonts", async (c) => c.json(googleFontsResponseSchema.parse({ fonts: await listGoogleFonts() })));
