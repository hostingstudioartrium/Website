import { z } from "zod";
import { slugSchema } from "./common";

/** Collections the CMS manages. "settings" holds exactly one entry (slug "site"). */
export const collectionSchema = z.enum(["projects", "settings"]);
export type CollectionName = z.infer<typeof collectionSchema>;

export const projectCategories = [
  "Cultural Pavilion",
  "Immersive Exhibition",
  "The Art of Flow",
  "Architectural Showcase",
  "Brand Environments",
] as const;

export const projectDataSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: slugSchema,
  category: z.enum(projectCategories),
  summary: z.string().trim().max(500),
  /** Key of an uploaded media object, or null when no image is set. */
  imageKey: z.string().regex(/^[a-z0-9-]+\.(jpg|png|webp|gif)$/).nullable(),
});
export type ProjectData = z.infer<typeof projectDataSchema>;

export const settingsDataSchema = z.object({
  studioEmail: z.email(),
  studioPhone: z.string().trim().max(40),
  studioAddress: z.string().trim().max(300),
  footerNote: z.string().trim().max(300),
});
export type SettingsData = z.infer<typeof settingsDataSchema>;

export const collectionDataSchemas = {
  projects: projectDataSchema,
  settings: settingsDataSchema,
} as const;

export const entryStatusSchema = z.enum(["draft", "published"]);
export type EntryStatus = z.infer<typeof entryStatusSchema>;

/** Body of POST and PUT requests. `data` is validated against the collection's schema on the API. */
export const entryInputSchema = z.object({
  status: entryStatusSchema,
  data: z.unknown(),
});
export type EntryInput = z.infer<typeof entryInputSchema>;

export const contentEntrySchema = z.object({
  id: z.string(),
  collection: collectionSchema,
  slug: z.string(),
  status: entryStatusSchema,
  data: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ContentEntry = z.infer<typeof contentEntrySchema>;

export const contentListSchema = z.object({
  items: z.array(contentEntrySchema),
});

export const mediaSchema = z.object({
  id: z.string(),
  key: z.string(),
  filename: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  url: z.string(),
  createdAt: z.string(),
});
export type Media = z.infer<typeof mediaSchema>;
