"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnEnter } from "@/components/animations/playOnEnter";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  children: ReactNode;
  /** Seconds between one item and the next. */
  stagger?: number;
  /** How far below its place an item starts, in pixels. */
  distance?: number;
};

// A gentle entrance: every element inside marked with data-reveal fades in and rises to its place, one after another,
// when the group scrolls into view. Once on the way down (see playOnEnter). Reduced motion: everything simply stands.
export function RevealGroup({ children, stagger = 0.12, distance = 40 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const group = ref.current;
      if (!group || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", group);
      gsap.set(items, { opacity: 0, y: distance });
      const timeline = gsap.timeline({ paused: true });
      timeline.to(items, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger });
      playOnEnter(group, timeline, "top 82%");
    },
    { scope: ref },
  );

  return <div ref={ref}>{children}</div>;
}
