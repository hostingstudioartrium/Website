"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { ArchMotif } from "@/components/media/ArchMotif";
import { MediaFrame } from "@/components/media/MediaFrame";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type StackItem = {
  image: string | null;
  title: string;
  caption: string;
  details: string;
};

type Props = {
  heading: string;
  pill: string;
  body: string;
  items: StackItem[];
};

const DROP_ANGLE = 60; // degrees from the flat baseline: where every new card lands (the front card of the fan)
const START_ANGLE = 90; // degrees: a new card starts upright and falls to DROP_ANGLE
const STEP_ANGLE = 15; // degrees: each card already on the stack lifts this much per new card
const MAX_ANGLE = 105; // degrees: the back card leans a little past upright, as in the design
const HOLD = 0.7; // length of the pause after each card lands, in steps, so the text can be read
const END_HOLD = 0.6; // length of the pause after the last card lands, before the page moves on
const SCROLL_PER_UNIT = 100; // percent of the viewport height of scrolling per unit of the timeline

// The angle is measured from the flat baseline: 90 is upright, lower is flatter.
// Cards hinge from one shared point (their top-left corner, which ends up at the bottom when they stand up), so
// each one fans out along its own spoke. The stack starts empty. Each step drops the next card from upright to
// DROP_ANGLE, then pauses. Every card already on the stack lifts STEP_ANGLE further, up to MAX_ANGLE.
// The orange pill and the paragraph below it show the text of the card that has just landed.
function angleFor(cardIndex: number, step: number) {
  return Math.min(MAX_ANGLE, DROP_ANGLE + STEP_ANGLE * (step - cardIndex));
}

// CSS rotates clockwise for positive values, and the fan opens upward, so the angle is negated.
const cssRotation = (angle: number) => -angle;

export function ExperienceStack({ heading, pill, body, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  const list: StackItem[] = items.length > 0
    ? items
    : [
        { image: null, title: "", caption: "", details: "" },
        { image: null, title: "", caption: "", details: "" },
        { image: null, title: "", caption: "", details: "" },
        { image: null, title: "", caption: "", details: "" },
      ];

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      const deck = gsap.utils.toArray<HTMLElement>("[data-stack-card]");
      const captions = gsap.utils.toArray<HTMLElement>("[data-caption]");
      const count = deck.length;
      if (!section || count === 0) return;

      // Pivot at the top-left corner of each card, which is the shared hinge point of the fan.
      deck.forEach((card, index) => gsap.set(card, { zIndex: index + 1, transformOrigin: "0% 0%" }));

      // Reduced motion: no animation. Show the finished fan and the last card's text.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        deck.forEach((card, index) => gsap.set(card, { autoAlpha: 1, rotation: cssRotation(angleFor(index, count - 1)) }));
        captions.forEach((caption, index) => gsap.set(caption, { autoAlpha: index === count - 1 ? 1 : 0 }));
        return;
      }

      const stepLength = 1 + HOLD;
      const total = count * stepLength + END_HOLD;

      // Animates on the way down only (see playOnScrollDown): scrolling back up passes the finished fan.
      playOnScrollDown(
        section,
        (callbacks) => {
          // Start state: empty stack, the first card's text showing so the pill and paragraph are never empty.
          gsap.set(deck, { autoAlpha: 0, rotation: cssRotation(START_ANGLE) });
          captions.forEach((caption, index) => gsap.set(caption, { autoAlpha: index === 0 ? 1 : 0 }));

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              // Pin just below the fixed header, so the heading is never hidden behind it.
              start: () => `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
              end: `+=${total * SCROLL_PER_UNIT}%`,
              pin: true,
              scrub: 1,
              invalidateOnRefresh: true,
              ...callbacks,
            },
          });

          for (let step = 0; step < count; step++) {
            const start = step * stepLength;

            // The new card falls from upright to the drop angle and fades in.
            timeline.fromTo(
              deck[step]!,
              { autoAlpha: 0, rotation: cssRotation(START_ANGLE) },
              { autoAlpha: 1, rotation: cssRotation(DROP_ANGLE), duration: 1, ease: "power2.in" },
              start,
            );

            // Every card already on the stack lifts a further step.
            for (let older = 0; older < step; older++) {
              timeline.to(
                deck[older]!,
                { rotation: cssRotation(angleFor(older, step)), duration: 1, ease: "power1.inOut" },
                start,
              );
            }

            // The text for the card that has just landed replaces the previous one: the old text fades out first,
            // then the new one fades in, so the two never overlap.
            if (step > 0) {
              timeline.to(captions[step - 1]!, { autoAlpha: 0, duration: 0.25 }, start);
              timeline.to(captions[step]!, { autoAlpha: 1, duration: 0.25 }, start + 0.25);
            }
          }

          // Final pause: the finished fan and the last card's text stay on screen while the reader finishes.
          timeline.to({}, { duration: END_HOLD }, count * stepLength);

          return () => timeline.progress(1);
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );

  return (
    // Exactly one screen tall below the header, so the whole section fits while it is pinned.
    <section ref={sectionRef} className="relative flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden bg-paper lg:h-[calc(100svh-var(--header-h))]">
      {/* Figma (1440 frame, sizes in vw = px / 14.4): text block 65px from the left edge. */}
      <div className="relative z-10 w-full px-6 py-12 lg:w-1/2 lg:px-[4.5vw] lg:py-0">
        <ArchMotif line="#ece0d5" background="#f9f4f0" base className="pointer-events-none absolute top-[-6.75vw] left-[28.9vw] hidden w-[41vw] lg:block" />

        <div className="relative">
          <h2 className="font-display text-5xl leading-[0.99] tracking-[0.17em] uppercase whitespace-pre-line lg:max-w-[32vw] lg:text-[3.8vw]">{heading}</h2>

          {/* The pill and the paragraph show the text of the card that has just landed. Every card's text is stacked
              in the same grid cell, so the block keeps the height of the longest one and nothing below it moves. */}
          <div className="grid">
            {list.map((item, index) => (
              <div key={index} data-caption className="[grid-area:1/1]">
                <p className="font-body mt-8 inline-flex items-center rounded-full bg-terracotta px-3 py-1.5 text-sm tracking-[0.25em] text-white uppercase lg:mt-[2vw] lg:h-[2.43vw] lg:px-[0.76vw] lg:py-0 lg:text-[1.26vw]">
                  {item.title || pill}
                </p>
                <p className="font-body mt-10 max-w-xl text-xs leading-[1.44] tracking-[0.12em] text-stone uppercase lg:mt-[3.2vw] lg:max-w-[41vw] lg:text-[1vw]">
                  {[item.caption, item.details].filter(Boolean).join(" ") || body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* The hinge (top-left corner of each card) sits right of centre, near the bottom. Cards are 470×310 in the
          design (32.6vw wide); they stand up as portrait cards and fan out to the right. On short screens the card
          size is limited by the section height, so the back card never runs off the top. */}
      <div className="pointer-events-none absolute inset-y-0 right-0 left-[52vw] z-20 hidden lg:block">
        {list.map((item, index) => (
          <div
            key={index}
            data-stack-card
            className="absolute top-[82%] left-[12vw] aspect-[47/31] w-[min(32.6vw,calc((100svh-var(--header-h))*0.68))] will-change-transform"
          >
            <MediaFrame
              image={item.image}
              label={item.title || `Stacked image ${index + 1}`}
              className="h-full w-full rounded-[1.4vw] shadow-xl"
              tone={index % 3 === 0 ? "dark" : index % 3 === 1 ? "warm" : "light"}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
