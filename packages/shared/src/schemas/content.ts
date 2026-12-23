import { z } from "zod";
import { fontChoiceSchema } from "./fonts";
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
  /** Font for headings and display text; null keeps the website's built-in font. */
  headingFont: fontChoiceSchema.nullable().default(null),
  /** Font for body text and menus; null keeps the website's built-in font. */
  bodyFont: fontChoiceSchema.nullable().default(null),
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

/** POST /api/admin/media/direct: asks to send one file straight from the browser to the photo storage. */
export const directUploadRequestSchema = z.object({
  filename: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
});

/** The form to send the file with, or null when this server's storage only takes files through POST /api/admin/media. */
export const directUploadResponseSchema = z.object({
  direct: z.object({ media: mediaSchema, url: z.string(), fields: z.record(z.string(), z.string()) }).nullable(),
});
export type DirectUploadResponse = z.infer<typeof directUploadResponseSchema>;
