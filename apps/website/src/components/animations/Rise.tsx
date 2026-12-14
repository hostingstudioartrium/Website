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
  /** ScrollTrigger start for the entrance. Default "top 90%". */
  start?: string;
};

export function Rise({ children, delay = 0, as = "span", className = "", start = "top 90%" }: Props) {
  const maskRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const mask = maskRef.current;
      const inner = mask?.firstElementChild;
      if (!mask || !(inner instanceof HTMLElement)) return;

      gsap.set(inner, { yPercent: 110 });
      inner.classList.remove("rise-start"); // GSAP holds it below the mask now, so the CSS can let go
      const timeline = gsap.timeline({ paused: true });
      timeline.to(inner, { yPercent: 0, duration: 0.7, ease: "power4.out" }, delay);
    },
    { scope: maskRef },
  );

  // A little padding at the bottom (taken back with a negative margin) so letters like g, p and y and italics are
  // not clipped by the mask.
  const maskClass = `block overflow-hidden pb-[0.15em] -mb-[0.15em] ${className}`;

  if (as === "div") {
    return (
      <div ref={(node) => { maskRef.current = node; }} className={maskClass}>
      <div className="rise-start will-change-transform">{children}</div>
      </div>
    );
  }
  return (
    <span ref={(node) => { maskRef.current = node; }} className={maskClass}>
      <span className="rise-start will-change-transform">{children}</span>
    </span>
  );
}