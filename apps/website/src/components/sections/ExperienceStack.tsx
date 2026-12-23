"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { ArchMotif } from "@/components/media/ArchMotif";
import { MediaFrame } from "@/components/media/MediaFrame";
import { Rise } from "@/components/animations/Rise";
import { isStacked } from "@/lib/layout";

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

const DROP_ANGLE = 60; // degrees from the flat baseline: the front (last) card of the finished fan
const START_ANGLE = 90; // degrees: a thrown card starts upright and tips to its final angle
const STEP_ANGLE = 15; // degrees between neighbouring cards in the finished fan
const MAX_ANGLE = 105; // degrees: the back card leans a little past upright, as in the design
const HOLD = 0.7; // length of the pause after each card lands, in steps, so the text can be read
const END_HOLD = 0.6; // length of the pause after the last card lands, before the page moves on
const THROW_SPIN = 90; // degrees: how far a thrown card spins around its own centre before it lands
const THROW_SCALE = 1.15; // a thrown card starts a little larger, as if lifted off the table, and shrinks as it lands
const SCROLL_PER_UNIT = 40; // percent of the viewport height of scrolling per unit of the timeline

// The angle is measured from the flat baseline: 90 is upright, lower is flatter.
// Cards hinge from one shared point (their top-left corner, which ends up at the bottom when they stand up), so
// each one fans out along its own spoke. The stack starts empty. Each step throws the next card straight to its
// angle in the finished fan (angleFor(index, count - 1)), then pauses. Cards already down do not move.
// The orange pill and the paragraph below it show the text of the card that has just landed.
function angleFor(cardIndex: number, step: number) {
  return Math.min(MAX_ANGLE, DROP_ANGLE + STEP_ANGLE * (step - cardIndex));
}

// CSS rotates clockwise for positive values, and the fan opens upward, so the angle is negated.
const cssRotation = (angle: number) => -angle;

export function ExperienceStack({ heading, pill, body, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  const list: StackItem[] =
    items.length > 0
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
      // Phones and portrait tablets get the swipe row instead of the pinned animation.
      if (isStacked()) return;
      // Pivot at the top-left corner of each card, which is the shared hinge point of the fan.
      deck.forEach((card, index) =>
        gsap.set(card, { zIndex: index + 1, transformOrigin: "0% 0%" }),
      );

      // Reduced motion: no animation. Show the finished fan and the last card's text.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        deck.forEach((card, index) =>
          gsap.set(card, {
            autoAlpha: 1,
            x: 0,
            y: 0,
            rotation: cssRotation(angleFor(index, count - 1)),
          }),
        );
        captions.forEach((caption, index) =>
          gsap.set(caption, { autoAlpha: index === count - 1 ? 1 : 0 }),
        );
        return;
      }

      // Far enough right that a waiting card sits fully past the screen edge (the section clips it). A function, so
      // it is measured again when ScrollTrigger refreshes after a resize.
      const offscreenX = () =>
        window.innerWidth * (isStacked() ? 1 : 0.6);
      // A thrown card arcs in from a little above where it lands.
      const throwHeight = () => -window.innerHeight * 0.3;

      // Each card's picture spins around its own centre while it flies, inside the outer element that keeps the
      // fan's hinge rotation, so the spin never moves the hinge point.
      const spins = deck.map(
        (card) => card.querySelector<HTMLElement>("[data-stack-spin]") ?? card,
      );

      const stepLength = 1 + HOLD;
      const total = count * stepLength + END_HOLD;

      // Animates on the way down only (see playOnScrollDown): scrolling back up passes the finished fan.
      playOnScrollDown(
        section,
        (callbacks) => {
          // Start state: empty stack, the first card's text showing so the pill and paragraph are never empty.
          gsap.set(deck, {
            autoAlpha: 1,
            x: offscreenX,
            y: throwHeight,
            rotation: cssRotation(START_ANGLE),
          });
          gsap.set(spins, { rotation: THROW_SPIN, scale: THROW_SCALE });
          captions.forEach((caption, index) =>
            gsap.set(caption, { autoAlpha: index === 0 ? 1 : 0 }),
          );

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              // Pin just below the fixed header, so the heading is never hidden behind it.
              start: () =>
                `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
              end: `+=${total * SCROLL_PER_UNIT}%`,
              pin: true,
              scrub: 1,
              invalidateOnRefresh: true,
              ...callbacks,
            },
          });

          for (let step = 0; step < count; step++) {
            const start = step * stepLength;

            // The new card is thrown in from beyond the right edge straight to its place in the finished fan (cards
            // already down stay where they are): it flies fast and slows as it lands (an arc from slightly above),
            // tips from upright to its final angle on the hinge, and spins around its own
            // centre, lifted a little off the table, settling flat with a small overshoot.
            timeline.fromTo(
              deck[step]!,
              {
                autoAlpha: 1,
                x: offscreenX,
                y: throwHeight,
                rotation: cssRotation(START_ANGLE),
              },
              {
                autoAlpha: 1,
                x: 0,
                y: 0,
                rotation: cssRotation(angleFor(step, count - 1)),
                duration: 1,
                ease: "power3.out",
              },
              start,
            );
            timeline.fromTo(
              spins[step]!,
              { rotation: THROW_SPIN, scale: THROW_SCALE },
              { rotation: 0, scale: 1, duration: 1, ease: "back.out(1.1)" },
              start,
            );

            // The text for the card that has just landed replaces the previous one: the old text fades out first,
            // then the new one fades in, so the two never overlap.
            if (step > 0) {
              timeline.to(
                captions[step - 1]!,
                { autoAlpha: 0, duration: 0.25 },
                start,
              );
              timeline.to(
                captions[step]!,
                { autoAlpha: 1, duration: 0.25 },
                start + 0.25,
              );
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
    <section
      ref={sectionRef}
      className="relative flex min-h-[calc(100svh-var(--header-h))] items-start lg:items-center overflow-hidden bg-paper lg:[--u:min(1vw,2.1svh)] lg:h-[calc(100svh-var(--header-h))]"
    >
      {/* Figma (1440 frame, sizes in vw = px / 14.4): text block 65px from the left edge. */}
      <div className="relative z-10 w-full px-6 pt-8 pb-12 lg:w-1/2 lg:px-[calc(var(--u)*4.5)] lg:py-0">
        <ArchMotif
          line="#ece0d5"
          className="pointer-events-none absolute top-[calc(var(--u)*-6.75)] left-full hidden w-[calc(var(--u)*37.5)] -translate-x-1/2 lg:block"
        />

        <div className="relative">
          <h2 className="font-display text-3xl leading-[0.99] tracking-[0.12em] lg:tracking-[0.17em] uppercase whitespace-pre-line lg:max-w-[calc(var(--u)*32)] lg:text-[calc(var(--u)*3.8)]">
            {" "}
            {heading.split("\n").map((line, index) => (
              <Rise key={index} delay={index * 0.1}>
                {line}
              </Rise>
            ))}
          </h2>

          {/* The pill and the paragraph show the text of the card that has just landed. Every card's text is stacked
              in the same grid cell, so the block keeps the height of the longest one and nothing below it moves. */}
          <div className="hidden lg:grid">
            {list.map((item, index) => (
              <div key={index} data-caption className="[grid-area:1/1]">
                <Rise as="div" delay={0.4}>
                  <p className="font-body mt-5 inline-flex items-center rounded-full bg-terracotta px-3 py-1.5 text-sx tracking-[0.25em] text-white uppercase lg:mt-[calc(var(--u)*2)] lg:h-[calc(var(--u)*2.43)] lg:px-[calc(var(--u)*0.76)] lg:py-0 lg:text-[calc(var(--u)*1.26)]">
                    {item.title || pill}
                  </p>
                </Rise>
                <Rise as="div" delay={0.5}>
                  <p className="font-body mt-5 max-w-xl text-[0.6875rem] leading-[1.44] tracking-[0.12em] text-stone uppercase lg:mt-[calc(var(--u)*3.2)] lg:max-w-[calc(var(--u)*41)] lg:text-[calc(var(--u)*1)]">
                    {[item.caption, item.details].filter(Boolean).join(" ") ||
                      body}
                  </p>
                </Rise>
              </div>
            ))}
          </div>
          {/* Phones: a row of cards to swipe sideways. Each card carries its own text. */}
          <div className="-mx-6 mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {list.map((item, index) => (
              <article
                key={index}
                className="flex w-[70vw] shrink-0 snap-center flex-col md:w-[42vw]"
              >
                <MediaFrame
                  image={item.image}
                  label={item.title || `Stacked image ${index + 1}`}
                  className="aspect-[3/4] w-full rounded-xl shadow-xl"
                  tone={
                    index % 3 === 0
                      ? "dark"
                      : index % 3 === 1
                        ? "warm"
                        : "light"
                  }
                />
                <p className="font-body mt-5 inline-flex w-fit items-center rounded-full bg-terracotta px-3 py-1.5 text-xs tracking-[0.25em] text-white uppercase">
                  {item.title || pill}
                </p>
                <p className="font-body mt-4 text-[0.6875rem] leading-[1.44] tracking-[0.12em] text-stone uppercase">
                  {[item.caption, item.details].filter(Boolean).join(" ") ||
                    body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* The hinge (top-left corner of each card) sits right of centre, near the bottom. Cards are 470×310 in the
          design (32.6vw wide); they stand up as portrait cards and fan out to the right. On short screens the card
          size is limited by the section height, so the back card never runs off the top. */}
      <div className="hidden pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[45%] lg:block lg:inset-y-0 lg:left-[calc(var(--u)*52)] lg:h-auto">
        {list.map((item, index) => (
          <div
            key={index}
            data-stack-card
            className="absolute top-[64%] left-[20vw] aspect-[47/31] w-[min(70vw,38svh)] will-change-transform lg:top-[82%] lg:left-[calc(var(--u)*12)] lg:w-[min(calc(var(--u)*32.6),calc((100svh-var(--header-h))*0.68))]"
          >
            <div
              data-stack-spin
              className="relative h-full w-full will-change-transform"
            >
              {/* The card is a wide box that the fan stands on its side. The photo is turned a quarter back, in a box
                  with the two sides swapped, so it fills the same card but stands upright. */}
              <MediaFrame
                image={item.image}
                label={item.title || `Stacked image ${index + 1}`}
                className="absolute! top-1/2 left-1/2 h-[calc(100%*47/31)] w-[calc(100%*31/47)] -translate-x-1/2 -translate-y-1/2 rotate-90 rounded-xl lg:rounded-[calc(var(--u)*1.4)] shadow-xl"
                tone={
                  index % 3 === 0 ? "dark" : index % 3 === 1 ? "warm" : "light"
                }
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
