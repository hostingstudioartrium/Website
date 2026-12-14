import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import type { Database } from "../types";

// A new upload is not used by any page until its form is saved: keep unused files this long after upload.
const GRACE_MS = 60 * 60 * 1000;

export type MediaCleanup = {
  /** Media files on disk that are kept (used by content, or uploaded recently). */
  kept: string[];
  /** Media files deleted from disk (and from the media table) because nothing uses them. */
  removed: string[];
  /** Whether a media file (by name) should stay published. */
  isKept: (name: string) => boolean;
};

/**
 * Deletes uploaded media that no content uses any more: not in any page section, project or setting, and uploaded
 * over an hour ago. Content stores media by file name (for example "1b2c….png"), so a file is used when its name
 * appears in the saved data. Runs before every publish, so old images do not pile up on the server.
 */
export async function cleanUnusedMedia(db: Database, dataDir: string): Promise<MediaCleanup> {
  const rows = [
    ...(await db.prepare("SELECT data FROM page_sections").all<{ data: string }>()).results,
    ...(await db.prepare("SELECT data FROM content_entries").all<{ data: string }>()).results,
  ];
  const used = rows.map((row) => String(row.data)).join("\n");

  const dir = join(dataDir, "media");
  const names = (await readdir(dir).catch(() => [] as string[])).filter((name) => !name.startsWith(".") && !name.endsWith(".tmp"));

  // Safety: with no saved content at all (an empty or broken database), delete nothing.
  if (used.trim() === "") return { kept: names, removed: [], isKept: () => true };

  // Upload time from the media table; a file without a row falls back to its file date.
  const uploadedRows = (await db.prepare("SELECT key, created_at FROM media").all<{ key: string; created_at: string }>()).results;
  const uploadedAt = new Map(uploadedRows.map((row) => [String(row.key), Date.parse(String(row.created_at))]));

  const kept: string[] = [];
  const removed: string[] = [];
  for (const name of names) {
    if (used.includes(name)) {
      kept.push(name);
      continue;
    }
    const since = uploadedAt.get(name) ?? (await stat(join(dir, name))).mtimeMs;
    if (Date.now() - since < GRACE_MS) {
      kept.push(name);
      continue;
    }
    await rm(join(dir, name), { force: true });
    await db.prepare("DELETE FROM media WHERE key = ?").bind(name).run();
    removed.push(name);
  }

  const keptSet = new Set(kept);
  return { kept, removed, isKept: (name) => keptSet.has(name) || used.includes(name) };
}
