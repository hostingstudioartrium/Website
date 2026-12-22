"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { jumpToTop, setLenis } from "./lenisStore";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

// Very fast wheel spins: the page may be at most this many screens behind the wheel. Without a limit, a hard spin
// throws the page through several pinned sections in a few frames, which looks like a glitch.
const MAX_AHEAD = 1.25;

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
    // Phones keep their own scrolling (no syncTouch): with it, a swipe the browser had already started was moved by both
    // the phone and Lenis, and the page jumped between the two positions.
    const lenis: Lenis = new Lenis({
      lerp: 0.08,
      autoRaf: false,
      wheelMultiplier: 0.8,
      virtualScroll: (data) => {
        if (data.event.type !== "wheel") return true;
        const direction = Math.sign(data.deltaY);
        const ahead = (lenis.targetScroll - lenis.animatedScroll) * direction;
        const room = Math.max(1, window.innerHeight * MAX_AHEAD - ahead); // never 0: the browser would scroll by itself
        if (Math.abs(data.deltaY) > room) data.deltaY = direction * room;
        return true;
      },
    });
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
