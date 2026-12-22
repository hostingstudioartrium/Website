import { starterPhotoKeys } from "@artrium/shared";
import type { MediaStore } from "../types";

/**
 * Adds the photos that ship with the code (the gallery's first photos) to a media store. They are only read from
 * `starter`: uploads, the list of files and deleting still belong to `store`, so cleaning up never touches them.
 */
export function withStarterMedia(store: MediaStore, starter: MediaStore): MediaStore {
  const storeFor = (key: string) => (starterPhotoKeys.has(key) ? starter : store);
  return {
    ...store,
    size: (key) => storeFor(key).size(key),
    get: (key, range) => storeFor(key).get(key, range),
    publicUrl: (key, preview) => storeFor(key).publicUrl?.(key, preview) ?? null,
  };
}
