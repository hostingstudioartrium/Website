import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Entrance animations that play once on the way down.
 *
 * The timeline plays when `trigger` reaches `start` while scrolling down, and then never again (no replay, no
 * reverse), however the reader scrolls, until they are back at the very top of the page. Only then is it reset, so
 * the next scroll down plays it again. Anything still on screen at the top of the page is left as it is, so it never
 * goes blank in front of the reader.
 *
 * The timeline must be paused and must set its own start state (for example with fromTo or a gsap.set beforehand).
 */
export function playOnEnter(trigger: Element, timeline: gsap.core.Timeline, start = "top 80%") {
  // Whether the entrance has played since the last reset. ScrollTrigger re-measures the page whenever its height
  // changes (images loading, sections pinning and unpinning) and can fire onEnter again while doing so; this flag
  // ignores those repeats.
  let played = false;

   ScrollTrigger.create({
    trigger,
    start,
    onEnter: () => {
      if (played) return;
      played = true;
      timeline.play(0);
    },
    // Re-measured while already past the start (for example after a pinned section above it has been released): the
    // entrance must still play, because onEnter does not fire for a page that is already past it.
    onRefresh: (self) => {
      if (played || self.progress <= 0) return;
      played = true;
      timeline.play(0);
    },
  });

  // Re-arm at the top of the page: this fires when the scroll position goes back above 1px.
  ScrollTrigger.create({
    start: 1,
    end: "max",
    onLeaveBack: () => {
      // Checked directly, not from ScrollTrigger's measurements: really at the top, and the element really below
      // the bottom of the screen (so hiding it again is never visible).
      const atTop = window.scrollY < 2;
      const belowScreen = trigger.getBoundingClientRect().top > window.innerHeight;
      if (!atTop || !belowScreen) return;
      played = false;
      timeline.pause(0);
    },
  });
}