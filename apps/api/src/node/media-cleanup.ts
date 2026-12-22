import type { Database, MediaStore } from "../types";
import type { LiveSite } from "./live-site";

// A new upload is not used by any page until its form is saved: keep unused files this long after upload.
const GRACE_MS = 60 * 60 * 1000;

export type MediaCleanup = {
  /** Media files that are kept (used by content, or uploaded recently). */
  kept: string[];
  /** Media files deleted (from the store and from the media table) because nothing uses them. */
  removed: string[];
  /** Whether a media file (by name) should stay published. */
  isKept: (name: string) => boolean;
};

/**
 * Deletes uploaded media that no content uses any more: not in any page section, project or setting, and uploaded
 * over an hour ago. Content stores media by file name (for example "1b2c….png"), so a file is used when its name
 * appears in the saved data. Runs before every publish, so old images do not pile up.
 * Files the live website still shows are kept too: it needs them until the rebuild is done, or longer when that fails.
 */
export async function cleanUnusedMedia(db: Database, media: MediaStore, live: LiveSite | null): Promise<MediaCleanup> {
  const rows = [
    ...(await db.prepare("SELECT data FROM page_sections").all<{ data: string }>()).results,
    ...(await db.prepare("SELECT data FROM content_entries").all<{ data: string }>()).results,
  ];
  const saved = rows.map((row) => String(row.data)).join("\n");

  const names = await media.list();

  // Safety: with no saved content at all (an empty or broken database), delete nothing.
  if (saved.trim() === "") return { kept: names, removed: [], isKept: () => true };

  // Without a view of the live website it is not known what it still shows: delete nothing this time.
  const shown = live ? await live.pages() : "";
  if (shown === null) return { kept: names, removed: [], isKept: () => true };
  const used = `${saved}\n${shown}`;

  // Upload time from the media table. A file without a row is kept, since it cannot be dated.
  const uploadedRows = (await db.prepare("SELECT key, created_at FROM media").all<{ key: string; created_at: string }>()).results;
  const uploadedAt = new Map(uploadedRows.map((row) => [String(row.key), Date.parse(String(row.created_at))]));

  const kept: string[] = [];
  const removed: string[] = [];
  for (const name of names) {
    const since = uploadedAt.get(name);
    if (used.includes(name) || since === undefined || Date.now() - since < GRACE_MS) {
      kept.push(name);
      continue;
    }
    await media.delete(name);
    await db.prepare("DELETE FROM media WHERE key = ?").bind(name).run();
    removed.push(name);
  }

  const keptSet = new Set(kept);
  return { kept, removed, isKept: (name) => keptSet.has(name) || used.includes(name) };
}
