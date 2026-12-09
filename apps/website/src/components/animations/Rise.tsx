"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnEnter } from "@/components/animations/playOnEnter";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  children: ReactNode;
  /** Seconds to wait after the text comes into view, so several Rises can follow one another. */
  delay?: number;
  /** "span" (default) can sit inside a heading or paragraph; "div" can wrap a whole paragraph or block. */
  as?: "span" | "div";
  className?: string;
};

// Text that rises out of its own line when it scrolls into view. The outer element is a mask (overflow hidden);
// the inner one starts just below it and slides up into place. It plays each time the reader scrolls down to it,
// never in reverse on the way up (see playOnEnter).
export function Rise({ children, delay = 0, as = "span", className = "" }: Props) {
  const maskRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const mask = maskRef.current;
      const inner = mask?.firstElementChild;
      if (!mask || !(inner instanceof HTMLElement)) return;

      gsap.set(inner, { yPercent: 110 });

      const timeline = gsap.timeline({ paused: true });
      timeline.to(inner, { yPercent: 0, duration: 1, ease: "power4.out" }, delay);
      playOnEnter(mask, timeline, "top 90%");
    },
    { scope: maskRef },
  );

  // A little padding at the bottom (taken back with a negative margin) so letters like g, p and y and italics are
  // not clipped by the mask.
  const maskClass = `block overflow-hidden pb-[0.15em] -mb-[0.15em] ${className}`;

  if (as === "div") {
    return (
      <div ref={(node) => { maskRef.current = node; }} className={maskClass}>
        <div className="will-change-transform">{children}</div>
      </div>
    );
  }
  return (
    <span ref={(node) => { maskRef.current = node; }} className={maskClass}>
      <span className="block will-change-transform">{children}</span>
    </span>
  );
}