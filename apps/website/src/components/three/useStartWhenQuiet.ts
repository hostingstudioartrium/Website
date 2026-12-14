"use client";

import { useEffect, useState } from "react";

/**
 * False at first, true once the page change has finished (PageTransition) and the browser has a quiet moment.
 *
 * Starting a 3D scene keeps the browser busy for a moment (it prepares the graphics), and while it is busy every
 * animation on the page stops. So 3D frames wait for this before they start their scene.
 */
export function useStartWhenQuiet(): boolean {
  const [start, setStart] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const begin = () => {
      const whenIdle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 300));
      whenIdle(
        () => {
          if (!cancelled) setStart(true);
        },
        { timeout: 1500 },
      );
    };
    // PageTransition sets data-page-arch on <html> while the page change plays, and sends this event at the end.
    const changing = "pageArch" in document.documentElement.dataset;
    if (changing) window.addEventListener("page-transition-end", begin, { once: true });
    else begin();
    return () => {
      cancelled = true;
      window.removeEventListener("page-transition-end", begin);
    };
  }, []);

  return start;
}