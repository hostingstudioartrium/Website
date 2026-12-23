"use client";

import { useEffect } from "react";
import { photoForScreen } from "@/lib/media";

/** Wait this long after the first page is ready, so the visible page always comes first. */
const START_DELAY_MS = 3000;

/**
 * Downloads the given photos once in the background, so the top of the next pages shows at once. Not with data saver on.
 * The photos come from two places (see mediaUrl): the website itself and Cloudinary. Each place has its own lane, so two
 * pages load ahead at the same time. A lane that has no photos of its own left helps the other one.
 */
export function PreloadImages({ urls }: { urls: string[] }) {
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    let cancelled = false;
    const queue = [...urls];

    const loadOne = (url: string) =>
      new Promise<void>((resolve) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => resolve(); // a missing photo is skipped, not retried
        image.src = photoForScreen(url); // the same copy the pages show
      });

    const lane = async (fromWebsite: boolean) => {
      while (!cancelled && queue.length > 0) {
        const own = queue.findIndex((url) => url.startsWith("/") === fromWebsite);
        const [url] = queue.splice(Math.max(own, 0), 1);
        if (url) await loadOne(url);
      }
    };

    const timer = window.setTimeout(() => {
      void lane(true);
      void lane(false);
    }, START_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [urls]);

  return null;
}
