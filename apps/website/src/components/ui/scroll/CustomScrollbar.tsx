"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { scrollToY } from "@/components/animations/lenisStore";
import { readingProgress, scrollForProgress } from "./readingProgress";
import { useScrollTracker, type ScrollState } from "./useScrollTracker";
import "./scroll-chrome.css";

const IDLE_MS = 900; // the ribbon dims this long after scrolling stops
const EASE = 0.3; // share of the remaining distance the ribbon covers each frame when the page changes under it

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The site's own scrollbar: a terracotta ribbon on the right edge that unrolls as the page is read (the browser's
 * scrollbar is hidden in scroll-chrome.css). Drag it, or click along it to glide there. Mouse and trackpad screens
 * only; touch screens keep their own.
 */
export function CustomScrollbar() {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const scroll = useRef<ScrollState | null>(null);
  const shown = useRef<number | null>(null); // the length on screen, easing toward the target
  const target = useRef(0);
  const frame = useRef(0);
  const dragging = useRef(false);
  const idle = useRef(0);

  const paint = (value: number) => rootRef.current?.style.setProperty("--p", value.toFixed(4));
  const ease = () => {
    frame.current = 0;
    const current = shown.current ?? target.current;
    const next = current + (target.current - current) * EASE;
    const done = Math.abs(target.current - next) < 0.0005;
    shown.current = done ? target.current : next;
    paint(shown.current);
    if (!done) frame.current = requestAnimationFrame(ease);
  };

  useScrollTracker((state) => {
    const previous = scroll.current;
    scroll.current = state;
    const root = rootRef.current;
    if (!root) return;
    root.dataset.empty = String(state.max < 2);

    target.current = readingProgress(state.y, state.max);
    if (shown.current === null || dragging.current) {
      // First paint, or the reader is dragging: follow exactly.
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      shown.current = target.current;
      paint(target.current);
    } else if (!frame.current) {
      frame.current = requestAnimationFrame(ease);
    }

    if (previous && previous.y !== state.y) {
      root.dataset.scrolling = "";
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(() => delete root.dataset.scrolling, IDLE_MS);
    }
  });

  useEffect(
    () => () => {
      window.clearTimeout(idle.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const scrollFor = (clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    const max = scroll.current?.max ?? 0;
    if (!rect || rect.height <= 0) return 0;
    return scrollForProgress(clamp01((clientY - rect.top) / rect.height), max);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !scroll.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "";
    scrollToY(scrollFor(event.clientY), true); // a click glides there
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!("dragging" in event.currentTarget.dataset)) return;
    dragging.current = true;
    scrollToY(scrollFor(event.clientY), false);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    delete event.currentTarget.dataset.dragging;
  };

  return (
    <div
      ref={rootRef}
      className="asb"
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div ref={trackRef} className="asb-track">
        <div className="asb-ribbon" />
      </div>
    </div>
  );
}
