"use client";

import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import { Rise } from "@/components/animations/Rise";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"home.behindScenes"> };

const SCROLL_PER_PHOTO = 60; // percent of the viewport height of scrolling for each photo that pops up

// The photos fill the screen from the bottom edge up, all the same width, edge to edge. Their tops form a staircase:
// the first starts near the top of the screen, and each one after it starts lower. The heading sits in the open space
// above the right-hand photos. A blur band runs along the bottom. Each photo starts blurred and rises from the bottom,
// coming into focus as it appears, one after another: the leftmost first.
export function BehindTheScenes({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const photos = Array.isArray(content.photos) && content.photos.length > 0
    ? content.photos
    : [{ label: "Photo 1", image: null }, { label: "Photo 2", image: null }, { label: "Photo 3", image: null }, { label: "Photo 4", image: null }];

  // Figma (1440 frame, 711px tall section): photo widths and heights as a share of the section, left to right.
  // The widths are proportions: the photos share the full screen width in these ratios, so every photo is fully
  // visible (in the design the fourth one runs off the right edge).
  // Extra photos continue the pattern, each a little shorter.
  const widthFor = (index: number) => [25.1, 29.9, 29.2, 29.2][index] ?? 29.2;
  const heightFor = (index: number) => [86.8, 75.8, 70.5, 56.1][index] ?? Math.max(30, 56.1 - 10 * (index - 3));

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      if (!section) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-photo]");

      // Animates on the way down only (see playOnScrollDown): scrolling back up passes the photos already in place.
      playOnScrollDown(
        section,
        (callbacks) => {
          gsap.set(items, { yPercent: 110, autoAlpha: 0, filter: "blur(14px)" });

          // While pinned, the photos rise one way only: the timeline follows the furthest point reached, so a small
          // scroll back up leaves every photo that has already risen in place. Easing towards that point over a
          // second gives the same smoothing as scrub: 1.
          const timeline = gsap.timeline({ paused: true });
          items.forEach((item, index) => {
            timeline.to(
              item,
              { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1, ease: "back.out(1.4)" },
              index,
            );
          });

          let furthest = 0;
          ScrollTrigger.create({
            trigger: section,
            // Pin just below the fixed header, so the heading in the top corner stays visible.
            start: () => `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
            end: `+=${items.length * SCROLL_PER_PHOTO}%`,
            pin: true,
            invalidateOnRefresh: true,
            ...callbacks,
            onUpdate: (self) => {
              if (self.progress <= furthest) return;
              furthest = self.progress;
              gsap.to(timeline, { progress: furthest, duration: 1, ease: "power1.out", overwrite: true });
            },
          });

          return () => {
            gsap.killTweensOf(timeline);
            timeline.progress(1);
          };
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative h-[calc(100svh-var(--header-h))] overflow-hidden bg-terracotta text-white lg:h-[min(49.4vw,calc(100svh-var(--header-h)))]">
      {/* Heading: right-aligned in the top-right corner, 69px from the right edge and 34px from the top. */}
      <div className="absolute inset-x-6 top-24 z-10 text-right lg:inset-x-auto lg:top-[2.36vw] lg:right-[4.8vw] lg:w-[47.3vw]">
                <h2 className="font-didone text-3xl leading-[1.17] tracking-[0.03em] uppercase lg:text-[2.5vw]">
          <Rise>{content.heading}</Rise>
        </h2>
        <p className="font-body mt-4 text-sm tracking-[0.1em] uppercase lg:mt-[2vw] lg:text-[1.11vw]">
          <Rise delay={0.2}>{content.label}</Rise>
        </p>
      </div>

      {/* Photos stand on the bottom edge with their tops in a staircase. On desktop they keep the design widths. */}
      <div className="absolute inset-0 flex items-end gap-2 lg:gap-[0.76vw]">
        {photos.map((photo, index) => (
          <div
            key={index}
            data-photo
            className="relative h-(--h) min-w-0"
            style={{ "--h": `${heightFor(index)}%`, flex: `${widthFor(index)} 1 0%` } as CSSProperties}
          >
            <MediaFrame image={photo.image} label={photo.label} className="h-full w-full rounded-xl lg:rounded-[1.1vw]" tone="warm" />
          </div>
        ))}
      </div>

      {/* Soft light band along the bottom edge (65px in the design). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[9.1%] bg-gradient-to-t from-white/35 to-white/5 backdrop-blur-sm"
      />
    </section>
  );
}
