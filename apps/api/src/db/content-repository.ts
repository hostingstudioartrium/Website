import type { CollectionName, ContentEntry, EntryStatus, Media } from "@artrium/shared";
import type { Database } from "../types";

type EntryRow = {
  id: string;
  collection: string;
  slug: string;
  status: string;
  data: string;
  created_at: string;
  updated_at: string;
};

type MediaRow = {
  id: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
  created_at: string;
};

function toEntry(row: EntryRow): ContentEntry {
  return {
    id: row.id,
    collection: row.collection as CollectionName,
    slug: row.slug,
    status: row.status as EntryStatus,
    data: JSON.parse(row.data) as Record<string, unknown>,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listEntries(
  db: Database,
  collection: CollectionName,
  options: { publishedOnly: boolean },
): Promise<ContentEntry[]> {
  const sql = options.publishedOnly
    ? "SELECT * FROM content_entries WHERE collection = ? AND status = 'published' ORDER BY updated_at DESC"
    : "SELECT * FROM content_entries WHERE collection = ? ORDER BY updated_at DESC";
  const result = await db.prepare(sql).bind(collection).all<EntryRow>();
  return result.results.map(toEntry);
}

export async function findEntryById(db: Database, id: string): Promise<ContentEntry | null> {
  const row = await db.prepare("SELECT * FROM content_entries WHERE id = ?").bind(id).first<EntryRow>();
  return row ? toEntry(row) : null;
}

export async function findEntryBySlug(
  db: Database,
  collection: CollectionName,
  slug: string,
): Promise<ContentEntry | null> {
  const row = await db
    .prepare("SELECT * FROM content_entries WHERE collection = ? AND slug = ?")
    .bind(collection, slug)
    .first<EntryRow>();
  return row ? toEntry(row) : null;
}

export async function insertEntry(db: Database, entry: ContentEntry): Promise<void> {
  await db
    .prepare(
      "INSERT INTO content_entries (id, collection, slug, status, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      entry.id,
      entry.collection,
      entry.slug,
      entry.status,
      JSON.stringify(entry.data),
      entry.createdAt,
      entry.updatedAt,
    )
    .run();
}

/** Returns false when no row matched the id. */
export async function updateEntry(db: Database, entry: ContentEntry): Promise<boolean> {
  const result = await db
    .prepare("UPDATE content_entries SET slug = ?, status = ?, data = ?, updated_at = ? WHERE id = ?")
    .bind(entry.slug, entry.status, JSON.stringify(entry.data), entry.updatedAt, entry.id)
    .run();
  return result.meta.changes > 0;
}

/** Returns false when no row matched the id. */
export async function deleteEntry(db: Database, id: string): Promise<boolean> {
  const result = await db.prepare("DELETE FROM content_entries WHERE id = ?").bind(id).run();
  return result.meta.changes > 0;
}

export async function insertMedia(db: Database, media: Omit<Media, "url">): Promise<void> {
  await db
    .prepare("INSERT INTO media (id, key, filename, content_type, size, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(media.id, media.key, media.filename, media.contentType, media.size, media.createdAt)
    .run();
}

export async function listMedia(db: Database): Promise<Omit<Media, "url">[]> {
  const result = await db.prepare("SELECT * FROM media ORDER BY created_at DESC").all<MediaRow>();
  return result.results.map((row) => ({
    id: row.id,
    key: row.key,
    filename: row.filename,
    contentType: row.content_type,
    size: row.size,
    createdAt: row.created_at,
  }));
}
