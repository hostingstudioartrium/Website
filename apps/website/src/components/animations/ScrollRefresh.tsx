"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// ScrollTrigger measures where each pinned section starts and ends once, when it is created. If the page then
// changes height (images or fonts finish loading, a hot reload in development), those measurements go stale: a
// pin starts late and the section jumps up to the header, and it ends early and leaves a gap above the section.
// This watches the page height and re-measures every trigger, in page order, whenever it changes.
export function ScrollRefresh() {
  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Triggers can be created out of page order (each section mounts on its own), so sort them first:
        // a pin lower down must be measured after the pins above it have added their scroll space.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }, 150);
    };

    const observer = new ResizeObserver(refresh);
    observer.observe(document.body);
    void document.fonts.ready.then(refresh);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return null;
}
