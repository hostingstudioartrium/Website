"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MediaFrame } from "@/components/media/MediaFrame";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type FanItem = {
  image: string | null;
  title: string;
};

type Props = {
  heading: string;
  body: string;
  items: FanItem[];
};

// Figma (1440 frame): the front card is 364×450. The cards behind it shrink and step out to the right, their right
// edges 155, 277 and 373px past the front card's, all centred on the same line.
const SCALES = [1, 0.862, 0.758, 0.613];
const OFFSETS = [0, 0.427, 0.76, 1.023]; // right-edge offset, as a share of the front card's width
const VISIBLE = SCALES.length;

const staticStyle = (index: number) =>
  index < VISIBLE
    ? { transform: `translateX(${OFFSETS[index]! * 100}%) scale(${SCALES[index]})`, transformOrigin: "100% 50%", zIndex: 100 - index }
    : { transform: `translateX(${OFFSETS[VISIBLE - 1]! * 100}%) scale(${SCALES[VISIBLE - 1]! * 0.9})`, transformOrigin: "100% 50%", zIndex: 0, opacity: 0 };

// Offsets are percentages of the card's own width, so they stay right when the window is resized.
// Cards scale from their right edge, so each one's right edge lands exactly on its offset.
const stateFor = (position: number) => {
  if (position < 0) return { xPercent: 240, opacity: 0, scale: 1, zIndex: 200 }; // waiting off to the right
  if (position > VISIBLE - 1) {
    return { xPercent: OFFSETS[VISIBLE - 1]! * 100, opacity: 0, scale: SCALES[VISIBLE - 1]! * 0.9, zIndex: 0 };
  }
  return { xPercent: OFFSETS[position]! * 100, opacity: 1, scale: SCALES[position]!, zIndex: 100 - position };
};

// The hero: the heading on the left, a stack of images on the right.
// The section is a normal part of the page: no pinning and no spacer, so nothing can snap or jump while scrolling.
// As you scroll past the section, the cards leave the stack one at a time. Scrolling back reverses it.
// Reduced motion: the stack is shown straight away.
export function WcwFan({ heading, body, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  const list: FanItem[] = items.length > 0 ? items : [{ image: null, title: "" }];

  useGSAP(
    () => {
      const section = sectionRef.current;
      const cards = gsap.utils.toArray<HTMLElement>("[data-fan-card]");
      const count = cards.length;
      if (!section || count === 0) return;

      // Tell GSAP where each card sits before any tween reads it (the stack is first drawn from the server's style).
      cards.forEach((card, index) => gsap.set(card, { transformOrigin: "100% 50%", x: 0, ...stateFor(index) }));

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // The exit, tied to the scroll: one step per card. It runs as the section moves up the screen, so it plays while
      // you scroll past it and reverses when you scroll back. Nothing is pinned, so nothing can snap.
      const exit = gsap.timeline({
        defaults: { duration: 1, ease: "power1.inOut" },
        scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true },
      });
      for (let step = 0; step < count; step++) {
        cards.forEach((card, index) => {
          // A card that has already left stays where it is.
          if (index >= step) exit.to(card, stateFor(index - step - 1), step);
        });
      }
    },
    { scope: sectionRef },
  );

  // lg:[--u:...] is this section's own size unit. Its design is 47.2 units tall, so the unit is only limited by the
  // screen height when 47.2 units would be taller than the screen (100 / 47.2 = 2.118). Otherwise it fills the width.
  // On desktop the section is one screen tall, with the heading and the stack centred in it (.wcw-fan in globals.css).
  return (
    <section
      ref={sectionRef}
      className="relative flex flex-col gap-10 overflow-hidden bg-white px-6 pt-[calc(var(--header-h)+2rem)] pb-16 min-h-lvh wcw-fan lg:block lg:[--u:min(1vw,2.118svh)] lg:min-h-0 lg:p-0"
    >
      {/* Figma: heading 64px from the left, 215px from the top of the page; body 502px from the top. */}
      <div className="wcw-fan-text lg:absolute lg:left-[calc(var(--u)*4.44)] lg:w-[calc(var(--u)*36)]">
        <h1 className="font-didone text-4xl leading-[1.23] tracking-[0.047em] text-terracotta uppercase whitespace-pre-line lg:text-[calc(var(--u)*3.63)]">
          {heading}
        </h1>
        <p className="font-body mt-6 max-w-md text-sm leading-[1.5] tracking-[0.084em] text-[#161615] uppercase lg:mt-[calc(var(--u)*2.6)] lg:max-w-[calc(var(--u)*33)] lg:text-[calc(var(--u)*1.06)]">
          {body}
        </p>
      </div>

      {/* The stack. The front card is 364×450, 636px from the left and 140px from the top of the page. */}
      <div className="relative h-[56vw] lg:absolute lg:inset-0 lg:h-auto">
        {list.map((item, index) => (
          <div
            key={index}
            data-fan-card
            className="wcw-fan-card absolute top-[2vw] left-0 h-[52vw] w-[42vw] will-change-transform lg:left-[calc(var(--u)*44.2)] lg:w-[calc(var(--u)*25.3)]"
            // The stacked state from the server, so the stack looks right before the script runs.
            style={staticStyle(index)}
          >
            <MediaFrame
              image={item.image}
              label={item.title || `Image ${index + 1}`}
              className="h-full w-full rounded-xl shadow-xl lg:rounded-[calc(var(--u)*0.7)]"
              tone={index % 3 === 0 ? "warm" : index % 3 === 1 ? "dark" : "light"}
            />
          </div>
        ))}
        {/* Thin terracotta rule under the stack. */}
        <div aria-hidden="true" className="wcw-fan-rule absolute left-[calc(var(--u)*44.2)] hidden h-px w-[calc(var(--u)*52.25)] bg-terracotta lg:block" />
      </div>
    </section>
  );
}
