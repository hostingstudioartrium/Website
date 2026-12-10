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

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  content: SectionData<"home.behindScenes">;
  /** Logo printed on the back of an opened photo (the header logo); the word ARTRIUM when empty. */
  cardLogo?: string | null;
};

const SCROLL_PER_PHOTO = 60; // percent of the viewport height of scrolling for each photo that pops up

// Desktop: the photos fill the screen from the bottom edge up, edge to edge. Their tops form a staircase: the first
// starts near the top of the screen, and each one after it starts lower. The heading sits in the open space above the
// right-hand photos. Each photo starts blurred and rises from the bottom, one after another: the leftmost first.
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
          // Phones slide in from a side; desktop rises from the bottom. Decided when the animation is built.
          const onPhone = window.matchMedia("(max-width: 1023px)").matches;
          gsap.set(
            items,
            onPhone
              ? { xPercent: (index: number) => (index % 2 === 0 ? -100 : 100), yPercent: 0, autoAlpha: 0, filter: "blur(14px)" }
              : { xPercent: 0, yPercent: 110, autoAlpha: 0, filter: "blur(14px)" },
          );

          // While pinned, the photos move one way only: the timeline follows the furthest point reached, so a small
          // scroll back up leaves every photo that has already arrived in place. Easing towards that point over a
          // second gives the same smoothing as scrub: 1.
          const timeline = gsap.timeline({ paused: true });
          items.forEach((item, index) => {
            timeline.to(
              item,
              { xPercent: 0, yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1, ease: "back.out(1.4)" },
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
      {/* Heading: centred on phones, right-aligned in the top-right corner on desktop (69px from the right edge and 34px from the top). */}
      <div className="absolute inset-x-6 top-24 z-10 text-center lg:inset-x-auto lg:top-[2.36vw] lg:right-[4.8vw] lg:w-[47.3vw] lg:text-right">
        <h2 className="font-didone text-3xl leading-[1.17] tracking-[0.03em] uppercase lg:text-[2.5vw]">
          <Rise>{content.heading}</Rise>
        </h2>
        <p className="font-body mt-4 text-sm tracking-[0.1em] uppercase lg:mt-[2vw] lg:text-[1.11vw]">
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
            style={
              {
                "--h-desktop": `${heightFor(index)}%`,
                "--w-desktop": widthFor(index),
              } as CSSProperties
            }
          >
            <MediaFrame image={photo.image} label={photo.label} className="h-full w-full rounded-xl lg:rounded-[1.1vw]" tone="warm" />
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

      {/* Soft light band along the bottom edge (65px in the design). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[9.1%] bg-gradient-to-t from-white/35 to-white/5 backdrop-blur-sm"
      />
    </section>
  );
}