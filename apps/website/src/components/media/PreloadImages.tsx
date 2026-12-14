"use client";

import { useEffect } from "react";

/** How many images load at the same time in the background. */
const LANES = 4;

/**
 * Downloads every image of the site in the background, once the first page has loaded, so the next pages
 * already have their photos when the visitor gets there. It renders nothing.
 */
export function PreloadImages({ urls }: { urls: string[] }) {
  useEffect(() => {
    let cancelled = false;

    const start = () => {
      let next = 0;
      const lane = async () => {
        while (!cancelled && next < urls.length) {
          const image = new Image();
          image.src = urls[next++];
          await image.decode().catch(() => undefined); // a photo that fails is skipped
        }
      };
      for (let i = 0; i < LANES; i++) void lane();
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", start);
    };
  }, [urls]);

  return null;
}
