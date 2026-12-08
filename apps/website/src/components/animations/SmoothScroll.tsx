"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis } from "./lenisStore";

gsap.registerPlugin(ScrollTrigger);

// Smooth scrolling for the whole site, with Lenis.
// Lenis runs on GSAP's ticker, so the scroll position and every ScrollTrigger animation update in the same frame
// (no lag between the page and pinned or scrubbed sections). Readers who ask for reduced motion get normal
// scrolling: Lenis honours prefers-reduced-motion by default.
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.1, autoRaf: false });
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
