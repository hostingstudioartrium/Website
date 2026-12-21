"use client";

import { Fragment, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  /** The background image or video, or null when nothing is uploaded: then the text simply stays. */
  background: ReactNode | null;
  headline: string;
  subline: string;
};

// How the scroll is shared out. Only the proportions matter: 1 is the time one word takes to disappear.
const WORDS = 2.5; // the words go one after another over this long
const IMAGE = 2.5; // then the image comes up from black
const OVERLAP = 0.8; // the image starts this long before the last word is gone, so the screen is never empty
const FULL = 1; // and stays, clear and complete, before the page moves on

/** Each word in its own box, so they can disappear one by one. Spaces and line breaks stay as they were typed. */
function words(text: string) {
  return text.split(/(\s+)/).map((part, index) =>
    part.trim() ? (
      <span key={index} data-hero-word className="inline-block">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

// The home page's opening, driven by the scroll: text on black, the words disappear one by one, then the image shows.
// The screen is sticky (CSS) and the empty block after it is the distance it stays for: change its height
// (h-[90svh]) to make the opening longer or shorter. Scrolling back up plays it backwards.
// Reduced motion: no scrolling effect, the text stands on the dimmed image.
export function HeroIntro({ background, headline, subline }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const travelRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const travel = travelRef.current;
      if (!travel || !backgroundRef.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-hero-word]", rootRef.current);
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { start: 0, end: () => travel.offsetHeight, scrub: 0.3, invalidateOnRefresh: true },
        })
        .to(items, { opacity: 0, y: -24, duration: 1, stagger: { amount: WORDS - 1 } })
        .to(backgroundRef.current, { opacity: 1, duration: IMAGE }, `-=${OVERLAP}`)
        .to({}, { duration: FULL });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="relative">
      <div className="sticky top-(--header-h) flex min-h-[calc(100svh-var(--header-h))] flex-col items-center justify-center overflow-hidden bg-ink px-6 text-center text-white">
        {background && (
          <div ref={backgroundRef} className="absolute inset-0 opacity-0 motion-reduce:opacity-40">
            {background}
          </div>
        )}
        <div className="relative z-10 py-12 lg:py-[calc(var(--u)*3)]">
          {/* max-w makes "Where imagination / finds its form" break where the design does, even without a typed line break. */}
          <h1 className="font-didone mx-auto text-5xl leading-[0.9] tracking-[0.02em] uppercase whitespace-pre-line sm:text-7xl lg:max-w-[calc(var(--u)*75)] lg:text-[calc(var(--u)*6.95)]">
            {words(headline)}
          </h1>
          <p className="font-didone mt-10 text-sm tracking-[0.3em] text-white/85 uppercase lg:mt-[calc(var(--u)*5.3)] lg:text-[calc(var(--u)*1.11)] lg:tracking-[0.52em]">
            {words(subline)}
          </p>
        </div>
      </div>
      {background && <div ref={travelRef} aria-hidden="true" className="h-[90svh] motion-reduce:hidden" />}
    </div>
  );
}
