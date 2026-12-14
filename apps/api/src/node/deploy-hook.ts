import { AppError } from "../errors";
import type { Database, Publisher } from "../types";
import { cleanUnusedMedia } from "./media-cleanup";

type Options = {
  /** The Vercel deploy hook URL (a secret, server only). Calling it starts a new build of the website. */
  url: string;
  db: Database;
  /** Folder holding media/ on this server. */
  dataDir: string;
};

/**
 * Publishes by asking the website host to rebuild. The content is already saved in the database, so the
 * rebuild reads the latest content from the API. Unused media is deleted first (see media-cleanup.ts).
 */
export function deployHookPublisher(options: Options): Publisher {
  return async () => {
    const media = await cleanUnusedMedia(options.db, options.dataDir);
    const response = await fetch(options.url, { method: "POST" });
    if (!response.ok) {
      console.error(`Publish: the deploy hook answered HTTP ${response.status}`);
      throw new AppError(502, "PUBLISH_FAILED", `The website rebuild could not be started (HTTP ${response.status}). Check the deploy hook URL.`);
    }
    return { status: "published", files: 0, removed: media.removed.length, commit: null, commitUrl: null };
  };
}
