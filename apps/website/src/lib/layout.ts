// Which layout the page is in. Must match the lg variant in app/globals.css: the desktop layout is for screens 1024px
// or wider that are at least as wide as tall (square screens included). Everything else (phones, tablets held upright) gets the stacked layout.

/** Media query that matches the stacked (phone and portrait tablet) layout. */
export const STACKED_QUERY = "(max-width: 1023px), (max-aspect-ratio: 999/1000)";

/** True when the stacked layout is showing. Only call it in the browser. */
export function isStacked() {
  return window.matchMedia(STACKED_QUERY).matches;
}
