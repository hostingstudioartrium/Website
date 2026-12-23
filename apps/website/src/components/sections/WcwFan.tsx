"use client";

import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { jumpToTop } from "@/components/animations/lenisStore";
import { STACKED_QUERY } from "@/lib/layout";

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

// Phones: the front card is as wide as the text, and the cards behind it peek out above it, each a little narrower.
// The stack fills the screen below the text, so the cards have no fixed shape there.
const PHONE_SCALES = [1, 0.92, 0.84, 0.76];
const PHONE_STEP = 6; // how far each card peeks out above the one in front, in % of the card's height

// Where a card sits: 0 is the front, below 0 has left to the right, past the last visible place is hidden at the back.
// Offsets are percentages of the card's own size, so they stay right when the window is resized. Cards scale from
// their right edge (desktop) or top edge (phones), so that edge lands exactly on its offset.
const stateFor = (position: number, phone: boolean) => {
  const left = position < 0;
  const hidden = position > VISIBLE - 1;
  const place = Math.min(Math.max(position, 0), VISIBLE - 1);
  const look = { opacity: hidden ? 0 : 1, zIndex: left ? 200 : hidden ? 0 : 100 - position };
  if (phone) {
    return {
      ...look,
      xPercent: left ? 120 : 0,
      yPercent: -PHONE_STEP * place,
      scale: PHONE_SCALES[place]! * (hidden ? 0.9 : 1),
    };
  }
  return {
    ...look,
    opacity: left ? 0 : look.opacity,
    xPercent: left ? 240 : OFFSETS[place]! * 100,
    yPercent: 0,
    scale: SCALES[place]! * (hidden ? 0.9 : 1),
  };
};

// The same places as CSS, for the page as it comes from the server. The classes on the card pick one by screen.
const cssTransform = (index: number, phone: boolean) => {
  const { xPercent, yPercent, scale } = stateFor(index, phone);
  return `translate(${xPercent}%, ${yPercent}%) scale(${scale})`;
};
const staticStyle = (index: number) => {
  const { opacity, zIndex } = stateFor(index, false);
  return { "--fan-phone": cssTransform(index, true), "--fan-desktop": cssTransform(index, false), opacity, zIndex } as CSSProperties;
};

// The hero: the heading on the left, a stack of images on the right (phones: below the heading, down to the bottom).
// The section is sticky (CSS), with a spacer after it inside the same wrapper. While the spacer scrolls by, the
// browser holds the section still and the cards leave the stack one at a time. When the last card has left, the
// sticky hold ends by itself and the page scrolls on. The last card stays in front.
// Scrolling back up during the hold plays the cards backwards, so they follow the scroll both ways.
// Only once the reader has gone on to the next section does the way back up show the full stack standing still and skip
// the hold, straight to the top of the page. That is the only time the script moves the scroll position. From the top,
// scrolling down plays it again.
// Sticky needs every element around it to be free of overflow hidden/auto/scroll (overflow-x: clip is fine).
export function WcwFan({ heading, body, items }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  const list: FanItem[] = items.length > 0 ? items : [{ image: null, title: "" }];

  useGSAP(
    () => {
      // Runs again when the window changes between the phone and the desktop layout ("all" always matches).
      gsap.matchMedia().add({ phone: STACKED_QUERY, always: "all" }, (context) => {
        const phone = Boolean(context.conditions?.phone);
        const wrap = wrapRef.current;
        const spacer = spacerRef.current;
        const cards = gsap.utils.toArray<HTMLElement>("[data-fan-card]", wrap);
        const count = cards.length;
        if (!wrap || !spacer || count === 0) return;

        // Tell GSAP where each card sits before any tween reads it (the stack is first drawn from the server's style).
        cards.forEach((card, index) => gsap.set(card, { transformOrigin: phone ? "50% 0%" : "100% 50%", x: 0, y: 0, ...stateFor(index, phone) }));

        // Reduced motion: no hold and no animation, the stack just stands there.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        // How long the hold is. Phones: shorter, so one swipe carries the cards out. lvh, so the length does not
        // change when a phone's address bar hides.
        const sizeSpacer = () => {
          spacer.style.height = `${Math.max(count - 1, 1) * (phone ? 25 : 40)}lvh`; // one step per card that leaves
        };
        sizeSpacer();

        // The exit: one step per card, except the last card, which stays in front. So the section never scrolls
        // away empty.
        const exit = gsap.timeline({ paused: true, defaults: { duration: 1, ease: "power1.inOut" } });
        for (let step = 0; step < Math.max(count - 1, 1); step++) {
          cards.forEach((card, index) => {
            // A card that has already left stays where it is.
            if (index >= step) exit.to(card, stateFor(index - step - 1, phone), step);
          });
        }

        // still: the reader has gone on to the next section, so the full stack stands still. It moves again only after a
        // return to the very top of the page.
        let still = false;
        const showStill = () => {
          still = true;
          exit.progress(0);
        };

        // The hold lasts from the wrapper's top reaching the top of the screen until its bottom reaches the bottom.
        // The cards follow the scroll, down and up, until the reader has gone on to the next section.
        ScrollTrigger.create({
          trigger: wrap,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            if (self.progress === 0) {
              // Back at the top: the full stack, ready to play on the next scroll down.
              still = false;
              exit.progress(0);
              return;
            }
            if (!still) {
              exit.progress(self.progress);
              return;
            }
            // Coming back up from the next section, nothing plays during the hold, so there is nothing to scroll through: go
            // to the top at once. The full stack stands still at every position of the hold, so the jump cannot be seen.
            const held = self.scroll() - self.start <= spacer.offsetHeight;
            if (self.direction < 0 && held) requestAnimationFrame(jumpToTop); // after this scroll update has finished
          },
        });

        // Once the section is fully off the top of the screen, put the full stack back, unseen, so scrolling back up
        // finds it standing still.
        ScrollTrigger.create({
          trigger: wrap,
          start: "bottom top",
          onEnter: showStill,
        });

        ScrollTrigger.addEventListener("refreshInit", sizeSpacer); // the window was resized
        return () => {
          spacer.style.height = "";
          ScrollTrigger.removeEventListener("refreshInit", sizeSpacer);
        };
      });
    },
    { scope: wrapRef },
  );

  // lg:[--u:...] is this section's own size unit. Its design is 47.2 units tall, so the unit is only limited by the
  // screen height when 47.2 units would be taller than the screen (100 / 47.2 = 2.118). Otherwise it fills the width.
  // Phones: svh, the height with the browser's bars showing, so the whole front photo is visible above them.
  // On desktop the section is one screen tall, with the heading and the stack centred in it (.wcw-fan in globals.css).
  return (
    <div ref={wrapRef}>
      <section
        ref={sectionRef}
        className="sticky top-0 flex flex-col gap-6 overflow-hidden bg-white px-6 pt-[calc(var(--header-h)+1.25rem)] pb-8 min-h-svh wcw-fan lg:block lg:[--u:min(1vw,2.118svh)] lg:min-h-0 lg:p-0"
      >
        {/* Figma: heading 64px from the left, 215px from the top of the page; body 502px from the top. */}
        <div className="wcw-fan-text lg:absolute lg:left-[calc(var(--u)*4.44)] lg:w-[calc(var(--u)*36)]">
          <h1 className="font-didone text-[clamp(1.85rem,8.6vw,2.25rem)] leading-[1.23] tracking-[0.047em] text-terracotta uppercase whitespace-pre-line lg:text-[calc(var(--u)*3.63)]">
            {heading}
          </h1>
          <p className="font-body mt-4 max-w-md text-sm leading-[1.5] tracking-[0.084em] text-[#161615] uppercase lg:mt-[calc(var(--u)*2.6)] lg:max-w-[calc(var(--u)*33)] lg:text-[calc(var(--u)*1.06)]">
            {body}
          </p>
        </div>

        {/* The stack. The front card is 364×450, 636px from the left and 140px from the top of the page. */}
        <div className="relative min-h-[50vw] flex-1 lg:absolute lg:inset-0 lg:min-h-0">
          {list.map((item, index) => (
            <div
              key={index}
              data-fan-card
              className="wcw-fan-card absolute inset-x-0 top-[15.3%] bottom-0 origin-top [transform:var(--fan-phone)] will-change-transform lg:right-auto lg:bottom-auto lg:origin-right lg:[transform:var(--fan-desktop)] lg:left-[calc(var(--u)*44.2)] lg:w-[calc(var(--u)*25.3)]"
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
