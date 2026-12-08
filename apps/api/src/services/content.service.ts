import {
  collectionDataSchemas,
  entryInputSchema,
  type CollectionName,
  type ContentEntry,
  type EntryInput,
} from "@artrium/shared";
import { AppError } from "../errors";
import {
  deleteEntry,
  findEntryById,
  findEntryBySlug,
  insertEntry,
  listEntries,
  updateEntry,
} from "../db/content-repository";
import type { Database } from "../types";

// The settings collection has exactly one entry with this slug.
const SETTINGS_SLUG = "site";

function nowIso(): string {
  return new Date().toISOString();
}

/** Parses the request body and validates `data` against the collection's schema. */
function parseInput(collection: CollectionName, body: unknown): EntryInput & { data: Record<string, unknown> } {
  const input = entryInputSchema.parse(body);
  const data = collectionDataSchemas[collection].parse(input.data) as Record<string, unknown>;
  return { status: input.status, data };
}

/** The slug a validated entry is stored under. Projects use their own slug; settings use a fixed one. */
function slugFor(collection: CollectionName, data: Record<string, unknown>): string {
  if (collection === "settings") return SETTINGS_SLUG;
  const slug = data.slug;
  if (typeof slug !== "string") throw new AppError(400, "VALIDATION_ERROR", "slug is required");
  return slug;
}

export function listCollection(
  db: Database,
  collection: CollectionName,
  options: { publishedOnly: boolean },
): Promise<ContentEntry[]> {
  return listEntries(db, collection, options);
}

export async function createEntry(
  db: Database,
  collection: CollectionName,
  body: unknown,
): Promise<ContentEntry> {
  const input = parseInput(collection, body);
  const slug = slugFor(collection, input.data);

  if (collection === "settings") {
    const existing = await findEntryBySlug(db, collection, SETTINGS_SLUG);
    if (existing) throw new AppError(409, "ALREADY_EXISTS", "Settings already exist. Update them instead.");
  }

  const timestamp = nowIso();
  const entry: ContentEntry = {
    id: crypto.randomUUID(),
    collection,
    slug,
    status: input.status,
    data: input.data,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  try {
    await insertEntry(db, entry);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE")) {
      throw new AppError(409, "SLUG_TAKEN", `An entry with slug "${slug}" already exists.`);
    }
    throw error;
  }
  return entry;
}

export async function updateCollectionEntry(
  db: Database,
  collection: CollectionName,
  id: string,
  body: unknown,
): Promise<ContentEntry> {
  const existing = await findEntryById(db, id);
  if (!existing || existing.collection !== collection) {
    throw new AppError(404, "NOT_FOUND", "Entry not found.");
  }

  const input = parseInput(collection, body);
  const entry: ContentEntry = {
    ...existing,
    slug: slugFor(collection, input.data),
    status: input.status,
    data: input.data,
    updatedAt: nowIso(),
  };

  try {
    await updateEntry(db, entry);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE")) {
      throw new AppError(409, "SLUG_TAKEN", `An entry with slug "${entry.slug}" already exists.`);
    }
    throw error;
  }
  return entry;
}

export async function removeCollectionEntry(
  db: Database,
  collection: CollectionName,
  id: string,
): Promise<void> {
  const existing = await findEntryById(db, id);
  if (!existing || existing.collection !== collection) {
    throw new AppError(404, "NOT_FOUND", "Entry not found.");
  }
  await deleteEntry(db, id);
}
