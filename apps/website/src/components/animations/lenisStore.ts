import type Lenis from "lenis";

// The page's Lenis instance, set by <SmoothScroll /> while it is mounted. Kept here so animation code can move the
// scroll position without importing the component.
let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

/**
 * Moves the scroll position at once, with no animation, and keeps Lenis in step.
 *
 * Lenis animates its own copy of the scroll position, so a plain window.scrollTo would be undone on the next frame.
 * Any smooth scrolling still in progress carries on from the new position, so a flick of the wheel is not cut short.
 */
export function jumpScrollTo(y: number) {
  if (!lenis) {
    window.scrollTo({ top: y, behavior: "instant" });
    return;
  }
  const ahead = lenis.targetScroll - lenis.animatedScroll;
  lenis.resize(); // the page height may just have changed (a pin was removed or added)
  lenis.scrollTo(y, { immediate: true, force: true });
  if (Math.abs(ahead) > 0.5) lenis.scrollTo(y + ahead, { force: true });
}

/** Goes straight to the top of the page, cancelling any smooth scrolling still in progress. */
export function jumpToTop() {
  lenis?.scrollTo(0, { immediate: true, force: true });
  window.scrollTo({ top: 0, behavior: "instant" });
}
