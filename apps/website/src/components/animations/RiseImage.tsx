"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnEnter } from "@/components/animations/playOnEnter";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  children: ReactNode;
  /** Seconds to wait after the image comes into view, so images next to each other follow one another. */
  delay?: number;
  /**
   * Start when the image's final place (its parent) comes into view. Without it, the image itself is measured, which
   * waits 160px lower, so it starts a little later. Needed where a section fits one screen exactly: there, the bottom
   * images would stay hidden until the reader scrolls past the section.
   */
  fromPlace?: boolean;
  className?: string;
};

// An image that rises from below when it scrolls into view: it moves up, unmasks from its bottom edge and settles
// from a slight zoom. The same entrance as the What We Create cards and the home carousel. It plays each time the
// reader scrolls down to it, never in reverse on the way up (see playOnEnter).
export function RiseImage({ children, delay = 0, fromPlace = false, className = "" }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const root = rootRef.current;
      const zoom = root?.firstElementChild;
      if (!root || !(zoom instanceof HTMLElement)) return;

      // Start: 160px low, fully masked from the top, the picture inside 25% larger.
      gsap.set(root, { y: 160, clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(zoom, { scale: 1.25 });

      const timeline = gsap.timeline({ paused: true });
      timeline
        .to(root, { y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "power4.out", clearProps: "clipPath" }, delay)
        .to(zoom, { scale: 1, duration: 1.0, ease: "power3.out" }, delay);

      // Trigger on the section-independent wrapper so each image plays when it reaches the screen.
      playOnEnter((fromPlace && root.parentElement) || root, timeline, "top 90%");
    },
    { scope: rootRef },
  );

    return (
    <div ref={rootRef} className={`overflow-hidden will-change-transform ${className}`}>
      <div className="h-full w-full will-change-transform">{children}</div>
    </div>
  );
}