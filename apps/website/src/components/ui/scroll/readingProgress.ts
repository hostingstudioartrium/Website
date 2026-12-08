import { ScrollTrigger } from "gsap/ScrollTrigger";
import { passingPins } from "@/components/animations/playOnScrollDown";

// How far down the page the reader is, for the scrollbar.
//
// A section that plays on the way down pins itself and adds scroll space while it plays, then removes that space and
// moves the page up by the same amount (see playOnScrollDown). Counting that space would make the bar run ahead
// while the section plays and jump back when it is removed. So it is left out: while such a section plays the page
// stands still and so does the bar, and the bar never jumps when the space comes or goes.

type Pin = { start: number; extra: number };

function passingSpans(): Pin[] {
  return ScrollTrigger.getAll()
    .filter((trigger) => passingPins.has(trigger) && trigger.end > trigger.start)
    .map((trigger) => ({ start: trigger.start, extra: trigger.end - trigger.start }))
    .sort((a, b) => a.start - b.start);
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Share of the page read (0 to 1) at scroll position `y`, where `max` is the largest scroll position. */
export function readingProgress(y: number, max: number): number {
  let read = y;
  let total = max;
  for (const pin of passingSpans()) {
    total -= pin.extra;
    read -= Math.min(Math.max(y - pin.start, 0), pin.extra);
  }
  return total > 0 ? clamp01(read / total) : 0;
}

/** The scroll position for a share of the page read: the opposite of readingProgress. */
export function scrollForProgress(progress: number, max: number): number {
  const spans = passingSpans();
  let y = clamp01(progress) * (max - spans.reduce((sum, pin) => sum + pin.extra, 0));
  // Past a section that has not played yet: skip over its scroll space (it plays on the way, then removes it).
  for (const pin of spans) if (y > pin.start) y += pin.extra;
  return Math.min(max, Math.max(0, y));
}
