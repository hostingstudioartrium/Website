import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Entrance animations that play on the way down only, like the pinned sections (see playOnScrollDown).
 *
 * The timeline plays from the start when `trigger` reaches `start` while scrolling down. Scrolling back up never
 * reverses it. Once the section is fully below the screen again (the reader has scrolled above it), the timeline is
 * reset to its start, out of sight, so the next scroll down plays it again.
 *
 * The timeline must be paused and must set its own start state (for example with fromTo or a gsap.set beforehand).
 */
export function playOnEnter(trigger: Element, timeline: gsap.core.Timeline, start = "top 80%") {
  ScrollTrigger.create({
    trigger,
    start,
    onEnter: () => timeline.play(0),
  });
  ScrollTrigger.create({
    trigger,
    start: "top bottom",
    onLeaveBack: () => timeline.pause(0),
  });
}
