"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { jumpToTop, setLenis } from "./lenisStore";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

// Smooth scrolling for the whole site, with Lenis.
// Lenis runs on GSAP's ticker, so the scroll position and every ScrollTrigger animation update in the same frame
// (no lag between the page and pinned or scrubbed sections). Readers who ask for reduced motion get normal
// scrolling: Lenis honours prefers-reduced-motion by default.
export function SmoothScroll() {
  const pathname = usePathname();

  // Every new page starts at the top. Next.js scrolls there itself, but Lenis keeps its own scroll position and
  // would put the old one back, so reset Lenis too. Runs before the new page is painted.
  useLayoutEffect(() => {
    if (!window.location.hash) jumpToTop();
  }, [pathname]);

  useEffect(() => {
    // Scroll speed. wheelMultiplier: how far one wheel notch (or trackpad swipe) moves, 1 = a normal page; it was 1.4,
    // which visitors found too fast. lerp: how quickly the page catches up each frame; lower glides more gently.
    // Phones scroll natively (Lenis leaves touch alone), so neither changes them.
    const lenis = new Lenis({ lerp: 0.08, autoRaf: false, wheelMultiplier: 0.8 });
    setLenis(lenis);

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000); // GSAP's ticker counts seconds, Lenis milliseconds
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0); // never skip time, or the scroll would stutter after a slow frame

    // When ScrollTrigger re-measures, pins may have added or removed scroll space: update Lenis's scroll limit.
    const resize = () => lenis.resize();
    ScrollTrigger.addEventListener("refresh", resize);

    return () => {
      ScrollTrigger.removeEventListener("refresh", resize);
      gsap.ticker.remove(tick);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
