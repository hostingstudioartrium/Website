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
  window.scrollTo({ top: 0, behavior: "instant" });
  // Not lenis.scrollTo(0): Lenis ignores it when it is already gliding to 0, and then throws the page back down.
  lenis?.reset();
}

/**
 * Scrolls to `y`. Smooth: an eased glide whose length grows with the distance (0.6 s to 1.8 s), then `onDone`.
 * Otherwise at once, keeping Lenis in step (for dragging a scrollbar).
 */
export function scrollToY(y: number, smooth: boolean, onDone?: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!lenis) {
    window.scrollTo({ top: y, behavior: smooth && !reduced ? "smooth" : "instant" });
    onDone?.();
    return;
  }
  if (!smooth || reduced) {
    lenis.scrollTo(y, { immediate: true, force: true });
    onDone?.();
    return;
  }
  const distance = Math.abs(y - window.scrollY);
  const duration = Math.min(1.8, Math.max(0.6, distance / 4000));
  lenis.scrollTo(y, { duration, force: true, easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: () => onDone?.() });
}

/**
 * Glides to the very top of the page. On the way up, sections that played on the way down are put back and add
 * their scroll space again (see playOnScrollDown), which can leave the glide short of the top: it then finishes there.
 */
export function glideToTop() {
  const finish = () => {
    if (window.scrollY > 1) jumpToTop();
  };
  scrollToY(0, true, () => {
    if (window.scrollY > 1) scrollToY(0, true, finish);
  });
}
