"use client";

import { useEffect } from "react";
import { photoForScreen } from "@/lib/media";

/** How many photos download at the same time. Two is gentle on the free server. */
const LANES = 2;
/** Wait this long after the first page is ready, so the visible page always comes first. */
const START_DELAY_MS = 3000;

/** Downloads the given photos once in the background, so the top of the next pages shows at once. Not with data saver on. */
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

    const worker = async () => {
      while (!cancelled && queue.length > 0) {
        const url = queue.shift();
        if (url) await loadOne(url);
      }
    };

    const timer = window.setTimeout(() => {
      for (let lane = 0; lane < LANES; lane++) void worker();
    }, START_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [urls]);

  return null;
}
