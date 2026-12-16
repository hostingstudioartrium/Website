"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { isStacked } from "@/lib/layout";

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

// The hero: the heading on the left, a stack of images on the right.
// The section is sticky, with a spacer under it: while the spacer scrolls by, the section stays put and the images leave the stack one at a time, the next one moving forward.
// Once they have all gone, scrolling back up shows the full stack standing still.
// Sticky rather than a GSAP pin, because the browser holds it itself and it cannot lag a frame behind the scroll.
// The spacer is only ever removed while the page is at rest: moving the scroll position mid-scroll makes the page snap.
// Sticky needs every element around it to be free of overflow hidden/auto/scroll (overflow-x: clip is fine).
// Back at the very top, the animation is ready to play again.
export function WcwFan({ heading, body, items }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  const list: FanItem[] = items.length > 0 ? items : [{ image: null, title: "" }];

  useGSAP(
    (_context, contextSafe) => {
      const wrap = wrapRef.current;
      const section = sectionRef.current;
      const spacer = spacerRef.current;
      const cards = gsap.utils.toArray<HTMLElement>("[data-fan-card]");
      const count = cards.length;
      if (!wrap || !section || !spacer || count === 0) return;

      // Offsets are percentages of the card's own width, so they stay right when the window is resized.
      // Cards scale from their right edge, so each one's right edge lands exactly on its offset.
      const stateFor = (position: number) => {
        if (position < 0) return { xPercent: 240, opacity: 0, scale: 1, zIndex: 200 };
        if (position > VISIBLE - 1) {
          return { xPercent: OFFSETS[VISIBLE - 1]! * 100, opacity: 0, scale: SCALES[VISIBLE - 1]! * 0.9, zIndex: 0 };
        }
        return { xPercent: OFFSETS[position]! * 100, opacity: 1, scale: SCALES[position]!, zIndex: 100 - position };
      };

      const resetStatic = () =>
        cards.forEach((card, index) => gsap.set(card, { transformOrigin: "100% 50%", x: 0, ...stateFor(index) }));
      resetStatic();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // The exit, driven by the scroll position: one step per card.
      const exit = gsap.timeline({ paused: true, defaults: { duration: 1, ease: "power1.inOut" } });
      for (let step = 0; step < count; step++) {
        cards.forEach((card, index) => {
          // A card that has already left stays where it is.
          if (index >= step) exit.to(card, stateFor(index - step - 1), step);
        });
      }

      let pin: ScrollTrigger | null = null;
      let played = false; // every card has left the stack
      let still = false; // the reader turned back up after that: the stack is shown again and no longer moves
      let leftHero = false; // the hero has been fully off screen since the animation last played
      let lastY = window.scrollY;

      const heroEnd = () => (pin ? pin.end : 0) + section.offsetHeight; // scroll position where the hero is out of view

      const showStill = contextSafe!(() => {
        still = true;
        exit.progress(0);
        resetStatic();
        // Hero still in view: fade the stack in instead of letting it pop.
        if (window.scrollY < heroEnd()) {
          gsap.fromTo(
            cards,
            { opacity: 0 },
            { opacity: (index: number) => stateFor(index).opacity, duration: 0.4 },
          );
        }
      });

      const track = () => {
        const y = window.scrollY;
        const goingUp = y < lastY;
        lastY = y;
        if (pin && y >= pin.end) played = true;
        if (pin && played && !still && goingUp) showStill();
        if (y >= heroEnd()) leftHero = true;
        // Back at the very top: ready to play again. Only after the hero has really been left, so a small movement
        // at the top can never replay it.
        else if (y <= 1 && leftHero) {
          played = still = leftHero = false;
          if (!pin) arm();
        }
      };

      // Phones: a shorter hold, so one swipe carries the cards out. Desktop keeps the full length.
      // lvh, so the length does not change when a phone's address bar hides.
      const sizeSpacer = () => {
        spacer.style.height = pin ? `${count * (isStacked() ? 25 : 40)}lvh` : "0px";
      };

      const arm = contextSafe!(() => {
        pin = ScrollTrigger.create({
          trigger: wrap,
          start: "top top",
          end: () => `+=${spacer.offsetHeight}`,
          onUpdate: (self) => {
            track();
            if (!still) exit.progress(self.progress);
          },
          onRefresh: (self) => {
            if (!still) exit.progress(self.progress);
          },
        });
        sizeSpacer();
        ScrollTrigger.refresh(); // the sections below have moved down
      });

      // The page has come to rest: if the spacer has done its job, remove it. The page gets shorter by its height
      // and the scroll position moves by the same amount, so nothing shifts on screen.
      const onRest = contextSafe!(() => {
        if (!pin || !played || (!still && window.scrollY < heroEnd())) return;
        const y = Math.max(0, window.scrollY - (pin.end - pin.start));
        pin.kill();
        pin = null;
        sizeSpacer();
        window.scrollTo({ top: y, behavior: "instant" });
        lastY = y;
        if (!still) {
          still = true;
          exit.progress(0);
          resetStatic();
        }
        ScrollTrigger.refresh(); // the sections below have moved up
      });

      arm();
      ScrollTrigger.addEventListener("refreshInit", sizeSpacer); // the window was resized
      window.addEventListener("scroll", track, { passive: true });
      ScrollTrigger.addEventListener("scrollEnd", onRest);

      return () => {
        spacer.style.height = "";
        ScrollTrigger.removeEventListener("refreshInit", sizeSpacer);
        window.removeEventListener("scroll", track);
        ScrollTrigger.removeEventListener("scrollEnd", onRest);
      };
    },
    { scope: wrapRef },
  );

  // lg:[--u:...] is this section's own size unit. Its design is 47.2 units tall, so the unit is only limited by the
  // screen height when 47.2 units would be taller than the screen (100 / 47.2 = 2.118). Otherwise it fills the width.
  // On desktop the section is one screen tall, with the heading and the stack centred in it (.wcw-fan in globals.css).
  return (
    <div ref={wrapRef}>
      <section
        ref={sectionRef}
        className="sticky top-0 flex flex-col gap-10 overflow-hidden bg-white px-6 pt-[calc(var(--header-h)+2rem)] pb-16 min-h-lvh wcw-fan lg:block lg:[--u:min(1vw,2.118svh)] lg:min-h-0 lg:p-0"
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
      <div ref={spacerRef} aria-hidden="true" />
    </div>
  );
}