"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export type ScrollState = {
  /** Scroll position, in px. */
  y: number;
  /** Largest scroll position, in px (0 when the page fits the screen). */
  max: number;
  /** y / max, from 0 to 1. */
  progress: number;
  /** Height of the screen and of the whole page, in px. */
  viewport: number;
  height: number;
};

/**
 * Calls `onFrame` with the scroll state at most once per frame: when the page scrolls, the window resizes, the page
 * changes, or ScrollTrigger re-measures (pins add and remove scroll space, which changes the page height).
 * `onFrame` should write to the DOM directly, not set React state, so scrolling never re-renders.
 */
export function useScrollTracker(onFrame: (state: ScrollState) => void) {
  const latest = useRef(onFrame);
  useEffect(() => {
    latest.current = onFrame;
  });
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const height = document.documentElement.scrollHeight;
      const viewport = window.innerHeight;
      const max = Math.max(0, height - viewport);
      const y = Math.min(max, Math.max(0, window.scrollY));
      latest.current({ y, max, progress: max > 0 ? y / max : 0, viewport, height });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    ScrollTrigger.addEventListener("refresh", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ScrollTrigger.removeEventListener("refresh", schedule);
    };
  }, [pathname]);
}
