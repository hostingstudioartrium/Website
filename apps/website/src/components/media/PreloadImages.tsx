"use client";

import { useEffect } from "react";
import { photoForScreen } from "@/lib/media";

/** How many photos download at the same time. Two is gentle on the free server. */
const LANES = 2;
/** Wait this long after the first page is ready, so the visible page always comes first. */
const START_DELAY_MS = 3000;

/** Downloads each photo once in the background, so the next pages show their photos at once. */
export function PreloadImages({ urls }: { urls: string[] }) {
  useEffect(() => {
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
