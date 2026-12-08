"use client";

import { useRef } from "react";
import { glideToTop } from "@/components/animations/lenisStore";
import { useScrollTracker } from "./useScrollTracker";
import "./scroll-chrome.css";

const SHOW_AFTER = 0.9; // screens scrolled before the button appears

/** A dark "Back to top" pill in the bottom-right corner that glides to the top of the page. Appears once the reader has scrolled. */
export function BackToTop() {
  const ref = useRef<HTMLButtonElement>(null);

  useScrollTracker((state) => {
    const button = ref.current;
    if (!button) return;
    const show = state.y > state.viewport * SHOW_AFTER;
    button.dataset.show = String(show);
    button.tabIndex = show ? 0 : -1;
  });

  return (
    <button ref={ref} type="button" className="btt" data-show="false" tabIndex={-1} onClick={glideToTop}>
      <span className="btt-label">Back to top</span>
      <svg className="btt-arrow" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
      </svg>
    </button>
  );
}
