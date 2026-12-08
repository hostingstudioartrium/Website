import { collectionSchema, contentListSchema, pageIds, sectionPageResponseSchema, type PageId } from "@artrium/shared";
import { Hono } from "hono";
import { AppError } from "../errors";
import { getPageSections } from "../services/section.service";
import { listCollection } from "../services/content.service";
import type { AppEnv } from "../types";

// Public, read-only content. Only published entries and saved sections are returned.
export const contentRoutes = new Hono<AppEnv>();

// GET /api/content/sections/:page: every section of one page, keyed by section key.
contentRoutes.get("/sections/:page", async (c) => {
  const page = c.req.param("page");
  if (!(pageIds as readonly string[]).includes(page)) throw new AppError(404, "NOT_FOUND", "Unknown page.");

  const sections = await getPageSections(c.env.DB, page as PageId);
  return c.json(sectionPageResponseSchema.parse({ page, sections }));
});

// GET /api/content/:collection: published entries of a collection.
contentRoutes.get("/:collection", async (c) => {
  const parsed = collectionSchema.safeParse(c.req.param("collection"));
  if (!parsed.success) throw new AppError(404, "NOT_FOUND", "Unknown collection.");

  const items = await listCollection(c.env.DB, parsed.data, { publishedOnly: true });
  return c.json(contentListSchema.parse({ items }));
});
