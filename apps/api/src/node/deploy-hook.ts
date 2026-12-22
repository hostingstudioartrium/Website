import { AppError } from "../errors";
import type { Database, MediaStore, Publisher } from "../types";
import type { LiveSite } from "./live-site";
import { cleanUnusedMedia } from "./media-cleanup";

type Options = {
  /** The Vercel deploy hook URL (a secret, server only). Calling it starts a new build of the website. */
  url: string;
  db: Database;
  media: MediaStore;
  /** The live website, or null when its address is not set. */
  live: LiveSite | null;
};

/**
 * Publishes by asking the website host to rebuild. The content is already saved in the database, so the
 * rebuild reads the latest content from the API. Unused media is deleted first (see media-cleanup.ts).
 */
export function deployHookPublisher(options: Options): Publisher {
  return async () => {
    // Tidying up must never stop a publish: when it fails, the next publish tries again.
    const removed = await cleanUnusedMedia(options.db, options.media, options.live).then(
      (media) => media.removed.length,
      (error: unknown) => {
        console.error("Publish: unused media could not be cleaned up", error);
        return 0;
      },
    );
    const response = await fetch(options.url, { method: "POST", signal: AbortSignal.timeout(30_000) }).catch((error: unknown) => {
      console.error("Publish: the deploy hook could not be reached", error instanceof Error ? error.name : error);
      throw new AppError(502, "PUBLISH_FAILED", "The website host could not be reached. Try again in a minute.");
    });
    if (!response.ok) {
      console.error(`Publish: the deploy hook answered HTTP ${response.status}`);
      throw new AppError(502, "PUBLISH_FAILED", `The website rebuild could not be started (HTTP ${response.status}). Check the deploy hook URL.`);
    }
    return { removed };
  };
}
