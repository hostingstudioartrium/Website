"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown, type PinCallbacks } from "@/components/animations/playOnScrollDown";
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
// Scrolling down pins the section and the images leave the stack one at a time, the next one moving forward.
// When the last one has gone the pin is released and the stack comes back in place, so scrolling up shows it still.
export function WcwFan({ heading, body, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  const list: FanItem[] = items.length > 0 ? items : [{ image: null, title: "" }];

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      const cards = gsap.utils.toArray<HTMLElement>("[data-fan-card]");
      const count = cards.length;
      if (!section || count === 0) return;

      // Cards scale from their right edge, so each one's right edge lands exactly on its offset.
      const stateFor = (position: number) => {
        const width = cards[0]!.offsetWidth;
        if (position < 0) return { x: width * 2.4, opacity: 0, scale: 1, zIndex: 200 };
        if (position > VISIBLE - 1) {
          return { x: width * OFFSETS[VISIBLE - 1]!, opacity: 0, scale: SCALES[VISIBLE - 1]! * 0.9, zIndex: 0 };
        }
        return { x: width * OFFSETS[position]!, opacity: 1, scale: SCALES[position]!, zIndex: 100 - position };
      };

      const resetStatic = () => cards.forEach((card, index) => gsap.set(card, { ...stateFor(index), yPercent: 0 }));
      gsap.set(cards, { transformOrigin: "100% 50%" });
      resetStatic();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // After the last card has left, the stack stays empty while the reader scrolls on, so the hero does not seem to
      // start again. The cards come back once the hero is off screen, or slide back in if the reader turns back up first.
      let comeBack: ScrollTrigger | null = null;
      const stopComeBack = () => {
        comeBack?.kill();
        comeBack = null;
      };
      const slideBackIn = () =>
        gsap.fromTo(
          cards,
          { yPercent: -15, opacity: 0 },
          {
            yPercent: 0,
            opacity: (index: number) => stateFor(index).opacity,
            duration: 0.6,
            ease: "power2.out",
            stagger: 0.08,
          },
        );
      let waitFrame = 0;
      const watchComeBack = contextSafe!(() => {
        comeBack = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "bottom top",
          onLeave: () => {
            stopComeBack();
            resetStatic(); // out of sight: put the stack back as it was
          },
          onUpdate: (self) => {
            if (self.direction !== -1) return;
            stopComeBack();
            resetStatic();
            slideBackIn();
          },
        });
        // Already past the hero (the page loaded further down): put the stack back at once.
        if (window.scrollY >= comeBack.end) {
          stopComeBack();
          resetStatic();
        }
      });
      const waitToComeBack = () => {
        stopComeBack();
        gsap.set(cards, { opacity: 0 });
        // Watch from the next frame: the page first jumps to make up for the removed pin, which must not count as
        // the reader scrolling up.
        cancelAnimationFrame(waitFrame);
        waitFrame = requestAnimationFrame(watchComeBack);
      };

      playOnScrollDown(
        section,
        (callbacks: PinCallbacks) => {
          cancelAnimationFrame(waitFrame);
          stopComeBack();
          resetStatic();

          // The exit, scrubbed by the scroll position: one step per card.
          const exit = gsap.timeline({ paused: true });
          for (let step = 0; step < count; step++) {
            cards.forEach((card, index) => {
              exit.to(card, { ...stateFor(index - (step + 1)), duration: 1, ease: "power1.inOut" }, step);
            });
          }

          ScrollTrigger.create({
            trigger: section,
            start: "top top",
                        // Phones: a shorter pin, so one swipe carries the cards out. Desktop keeps the full length.
            end: () => `+=${count * (isStacked() ? 45 : 100)}%`,
            pin: true,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              resetStatic();
              exit.invalidate().progress(self.progress);
              callbacks.onRefresh(self);
            },
            onLeave: callbacks.onLeave,
            onUpdate: (self) => exit.progress(self.progress),
          });

          // Finished: the stack stays empty until the hero is off screen (see waitToComeBack).
          return () => {
            exit.kill();
            resetStatic();
            waitToComeBack();
          };
        },
        contextSafe,
        // The hero is at the top of the page, so it re-arms when the reader is back at the very top.
        1,
      );

      return () => cancelAnimationFrame(waitFrame);
    },
    { scope: sectionRef },
  );

  // lg:[--u:...] is this section's own size unit. Its design is 47.2 units tall, so the unit is only limited by the
  // screen height when 47.2 units would be taller than the screen (100 / 47.2 = 2.118). Otherwise it fills the width.
  // On desktop the section is one screen tall, with the heading and the stack centred in it (.wcw-fan in globals.css).
  return (
    <section
      ref={sectionRef}
      className="relative flex flex-col gap-10 overflow-hidden bg-white px-6 pt-[calc(var(--header-h)+2rem)] pb-16 wcw-fan lg:block lg:[--u:min(1vw,2.118svh)] lg:min-h-0 lg:p-0"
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
