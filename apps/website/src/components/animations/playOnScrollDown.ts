import { ScrollTrigger } from "gsap/ScrollTrigger";
import { jumpScrollTo } from "./lenisStore";

/** The pins this module will remove once they have played: their scroll space is only there for a while. */
export const passingPins = new WeakSet<ScrollTrigger>();

/** Callbacks to spread into a pinned ScrollTrigger's config. */
export type PinCallbacks = {
  onLeave: (self: ScrollTrigger) => void;
  onRefresh: (self: ScrollTrigger) => void;
};

/** Builds a section's animation: sets its start state, creates the pinned ScrollTrigger with `callbacks` spread into
 *  its config, and returns a function that jumps the animation to its end state. */
type Build = (callbacks: PinCallbacks) => () => void;

/**
 * Scroll-driven sections animate on the way down only.
 *
 * Scrolling down: the section pins and plays as usual. When the reader scrolls past its end, the animation is
 * finished, the pin is removed and the scroll space it added is taken out of the page, so scrolling back up passes
 * the section as ordinary, static content instead of replaying the animation in reverse.
 *
 * Once the reader has scrolled back up above the section (it is fully below the screen again), it is rebuilt from
 * its start state, so the next scroll down plays it again.
 *
 * Pass useGSAP's contextSafe so animations created when the section is rebuilt are cleaned up on unmount.
 *
 * rearmAt is where the section is rebuilt, as a ScrollTrigger start. The default re-arms once the section is fully
 * below the screen. A section at the very top of the page can never be below the screen, so it passes a scroll
 * position instead (1: the reader is back at the top of the page). Its start state must then look the same as its
 * finished state, because it is rebuilt while it is on screen.
 */
export function playOnScrollDown(
  section: Element,
  build: Build,
  contextSafe?: <F extends (callbacks: PinCallbacks) => unknown>(fn: F) => F,
  rearmAt: string | number = "top bottom",
) {
  // The finisher is handed back inside an object: a function returned from a GSAP context is registered as its
  // cleanup, which would play the finished state whenever the context is reverted (React runs effects twice in dev).
  const boxed = (callbacks: PinCallbacks) => ({ finish: build(callbacks) });
  const safeBuild = contextSafe ? contextSafe(boxed) : boxed;
  let released = false;
  // Triggers already removed: a late onRefresh from an old build must not touch the current one.
  const killed = new WeakSet<ScrollTrigger>();

  let building = false;

  const release = (self: ScrollTrigger) => {
    // The page can already be scrolled past the section while it is being built, and ScrollTrigger then calls
    // onLeave from inside build(), before there is a finisher to call: release it on the next frame instead.
    if (building) {
      requestAnimationFrame(() => release(self));
      return;
    }
    if (released || killed.has(self)) return;
    released = true;
    killed.add(self);

    // The pin added (end - start) pixels of scroll space above the reader's position. Removing it would make the
    // page jump down by that much, so scroll up by the same amount to keep the view where it is.
    const target = Math.max(0, window.scrollY - (self.end - self.start));
    self.kill(); // unpins the section and removes its spacer (this also resets the animation it drives)
    finish(); // so put the finished state back afterwards
    jumpScrollTo(target);
        console.log("release", { scrollY: window.scrollY, target });
    // Sections further down moved up, so re-measure their triggers.
    ScrollTrigger.refresh();
  };

  const callbacks: PinCallbacks = {
    onLeave: release,
    // The page can load (or re-measure) already scrolled past the section: release it straight away.
    onRefresh: (self) => {
      if (!killed.has(self)) passingPins.add(self);
      if (self.scroll() > self.end) requestAnimationFrame(() => release(self));
    },
  };

  const rebuild = () => {
    building = true;
    try {
      return safeBuild(callbacks).finish;
    } finally {
      building = false;
    }
  };
  let finish = rebuild();

  // Re-arm: when the section's top drops back below the bottom of the screen (the reader is above it), rebuild it.
  // The new pin's scroll space is added below the section, so nothing the reader sees moves.
  ScrollTrigger.create({
    trigger: section,
    start: rearmAt,
    onLeaveBack: () => {
      if (!released) return;
      released = false;
      finish = rebuild();
      ScrollTrigger.refresh();
    },
  });
}
