"use client";

import { useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import type { SectionData } from "@artrium/shared";
import { Lightbox } from "@/components/media/Lightbox";
import { MediaFrame } from "@/components/media/MediaFrame";
import { Rise } from "@/components/animations/Rise";
import { mediaUrl } from "@/lib/media";
import { isStacked } from "@/lib/layout";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  content: SectionData<"home.behindScenes">;
  /** Logo printed on the back of an opened photo (the header logo); the word ARTRIUM when empty. */
  cardLogo?: string | null;
};

const SCROLL_PER_PHOTO = 30; // percent of the viewport height of scrolling for each photo that pops up

// Desktop: the photos fill the screen from the bottom edge up, edge to edge. All are equally wide and their tops go
// down like even stairs: the first fills the full height, and each one after it is one step lower. The heading sits in
// the open space above the right-hand photos. The photos rise from the bottom one after another, the leftmost first.
// Phones (below 1024px): the photos are a 2 × 2 grid of squares, each sliding in from a side. The heading is centred.
// Tapping a photo opens it large with the same flip as the collage: it turns out of the photo and shows the logo on
// its back.
export function BehindTheScenes({ content, cardLogo }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState<{ index: number; origin: HTMLElement } | null>(null);
  const photos = Array.isArray(content.photos) && content.photos.length > 0
    ? content.photos
    : [{ label: "Photo 1", image: null }, { label: "Photo 2", image: null }, { label: "Photo 3", image: null }, { label: "Photo 4", image: null }];

  const openSrc = opened === null ? null : mediaUrl(photos[opened.index]?.image);

  // Photo height as a share of the section: 100, 88, 76, 64, ... (Figma: tops at 0, 85, 168 and 254 of 711px).
  const STEP = 12;
  const heightFor = (index: number) => Math.max(28, 100 - STEP * index);

   useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      if (!section) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // Phones and portrait tablets: no pinned animation. The photos are simply shown in their grid.
      if (isStacked()) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-photo]");

      // Animates on the way down only (see playOnScrollDown): scrolling back up passes the photos already in place.
      playOnScrollDown(
        section,
        (callbacks) => {
          // Desktop: each photo rises from the bottom.
          gsap.set(items, { yPercent: 110, autoAlpha: 0 });

          // While pinned, the photos move one way only. The timeline follows the furthest point reached.
          const timeline = gsap.timeline({ paused: true });
          items.forEach((item, index) => {
            timeline.to(
              item,
              { yPercent: 0, autoAlpha: 1, duration: 1, ease: "back.out(1.4)" },
              index,
            );
          });

          ScrollTrigger.create({
            trigger: section,
            // Pin just below the fixed header, so the heading in the top corner stays visible.
            start: () => `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
            end: `+=${items.length * SCROLL_PER_PHOTO}%`,
            pin: true,
            invalidateOnRefresh: true,
            ...callbacks,
            onUpdate: (self) => {
              // Short smoothing (was 1 second): the photos stay close to the scroll, so a fast scroll cannot bunch them up.
              gsap.to(timeline, { progress: self.progress, duration: 0.3, ease: "power1.out", overwrite: true });
            },
          });

          // When the pin releases, finish the photos that are still to come over 0.6 seconds, instead of jumping.
          return () => {
            gsap.to(timeline, { progress: 1, duration: 0.6, ease: "power1.out", overwrite: true });
          };
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );
  // The section is exactly one screen tall below the header on every screen, so it fills the screen while pinned.
  return (
    <section ref={sectionRef} className="relative h-[calc(100svh-var(--header-h))] overflow-hidden bg-terracotta text-white">
      {/* Heading: centred on phones, right-aligned in the top-right corner on desktop (69px from the right edge and 34px from the top). */}
      <div className="bts-heading absolute inset-x-6 top-24 z-10 text-center lg:inset-x-auto lg:top-[calc(var(--u)*2.36)] lg:right-[calc(var(--u)*4.8)] lg:w-[calc(var(--u)*47.3)] lg:text-right">
        <h2 className="font-didone text-3xl leading-[1.17] tracking-[0.03em] text-balance uppercase lg:text-[calc(var(--u)*2.5)]">
          <Rise>{content.heading}</Rise>
        </h2>
        <p className="font-body mt-4 text-sm tracking-[0.1em] uppercase lg:mt-[calc(var(--u)*1)] lg:text-[calc(var(--u)*1.11)]">
          <Rise delay={0.2}>{content.label}</Rise>
        </p>
      </div>

      {/* Desktop: photos stand on the bottom edge with their tops in a staircase. Phones: a 2 × 2 grid of squares. */}
      <div className="bts-strip">
        {photos.map((photo, index) => (
          <button
            key={index}
            type="button"
            data-photo
            disabled={!photo.image}
            onClick={(event) => setOpened({ index, origin: event.currentTarget })}
            aria-label={`Open photo ${index + 1}`}
            className="min-w-0 cursor-zoom-in bts-photo"
            style={{ "--h-desktop": `${heightFor(index)}%` } as CSSProperties}
          >
            <MediaFrame image={photo.image} label={photo.label} className="h-full w-full rounded-xl lg:rounded-[calc(var(--u)*1.1)]" tone="warm" />
          </button>
        ))}
      </div>

      {/* Full-size view: the photo flips out of its place as a printed photo (see Lightbox). */}
      <Lightbox
        src={openSrc}
        alt={opened ? `Photo ${opened.index + 1}` : ""}
        origin={opened?.origin}
        backLogo={cardLogo}
        onClose={() => setOpened(null)}
      />
    </section>
  );
}