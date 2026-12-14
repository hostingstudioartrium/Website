import { createReadStream } from "node:fs";
import { mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { Readable } from "node:stream";
import type { MediaStore } from "../types";

export const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".glb": "model/gltf-binary",
};

/** Media files in one folder on disk, one file per key. Used in development. */
export function fileMediaStore(dir: string): MediaStore {
  // Keys are checked by the routes; refusing anything that is not a plain file name keeps paths inside `dir`.
  const pathFor = (key: string) => {
    if (basename(key) !== key || key.startsWith(".")) throw new Error("Invalid media key.");
    return join(dir, key);
  };

  const fileStat = async (key: string) => {
    try {
      const info = await stat(pathFor(key));
      return info.isFile() ? info : null;
    } catch {
      return null;
    }
  };

  return {
    async put(key, data) {
      await mkdir(dir, { recursive: true });
      // Write to a temporary name first, so a half-written file is never served.
      const temporary = `${pathFor(key)}.${process.pid}.tmp`;
      await writeFile(temporary, new Uint8Array(data));
      await rename(temporary, pathFor(key));
    },

    async size(key) {
      return (await fileStat(key))?.size ?? null;
    },

    async get(key, range) {
      const info = await fileStat(key);
      if (!info) return null;
      const stream = createReadStream(pathFor(key), range);
      return {
        body: Readable.toWeb(stream) as ReadableStream<Uint8Array>,
        size: info.size,
        contentType: CONTENT_TYPES[extname(key)] ?? "application/octet-stream",
        etag: `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`,
      };
    },

    async list() {
      return (await readdir(dir).catch(() => [] as string[])).filter((name) => !name.startsWith(".") && !name.endsWith(".tmp"));
    },

    async delete(key) {
      await rm(pathFor(key), { force: true });
    },
  };
}
