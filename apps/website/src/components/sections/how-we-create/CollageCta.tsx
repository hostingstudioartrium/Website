"use client";

import type { SectionData } from "@artrium/shared";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"hwc.collage"> };

// Each card's place inside the fan (back to front), measured from the Figma frame.
const places = [
  "top-0 left-[3%] -rotate-3",
  "top-[6%] left-[15%] rotate-[5deg]",
  "top-[17%] left-0 rotate-[-6deg]",
  "top-[33%] left-[9%] rotate-[5deg]",
];
const tones = ["light", "warm", "dark", "warm"] as const;

// Scroll pause after each drop, in timeline units (one drop = 1 unit).
const HOLD = 0.8;
// How long the section stays pinned. Longer = more scrolling for the whole sequence.
const PIN_LENGTH = "+=400%";

// Closing collage before the footer. While the section is pinned, the scroll drops in the
// ART logo, then each photo with a pause after it. Once all have landed, a photo pops on
// hover and opens large on click, over a blurred page.
export function CollageCta({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const openSrc = openIndex === null ? null : mediaUrl(content.images[openIndex]?.image);

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      if (!section) return;

      // Reduced motion: no pinning or dropping. data-ready stays "true", so hover and click work at once.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      let previous: gsap.core.Timeline | null = null;

      // Plays on the way down only: once the reader scrolls past, the collage stays landed and static.
      playOnScrollDown(
        section,
        (callbacks) => {
          previous?.kill();
          // Hover and click stay off until every photo has landed.
          section.dataset.ready = "false";

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: "center center",
              end: PIN_LENGTH,
              pin: true,
              scrub: 1,
              ...callbacks,
            },
            onUpdate: () => {
              const settled = timeline.labels.settled ?? Number.POSITIVE_INFINITY;
              section.dataset.ready = timeline.time() >= settled ? "true" : "false";
            },
          });
          previous = timeline;

          // 1. The logo drops in first.
          timeline.from("[data-collage-art]", { y: -240, opacity: 0, ease: "power2.out", duration: 1 });

          // 2. Each photo drops after a pause (">+HOLD" = HOLD after the previous drop ends). Back card first.
          section.querySelectorAll<HTMLElement>("[data-collage-card]").forEach((card, index) => {
            timeline.from(
              card,
              { y: -420, rotation: index % 2 === 0 ? -14 : 14, opacity: 0, ease: "power2.out", duration: 1 },
              `>+${HOLD}`,
            );
          });

          // 3. Everything has landed: mark it, then hold the pin a little longer before the page moves on.
          timeline.addLabel("settled", `>+${HOLD}`).to({}, { duration: 1 });

          return () => {
            timeline.progress(1);
            section.dataset.ready = "true";
          };
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );

  // Open and close the native <dialog>. showModal() puts it above everything, traps focus and
  // closes on Esc. The page under it cannot scroll while it is open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (openSrc) {
      if (!dialog.open) dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (dialog.open) {
      dialog.close();
    }

    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [openSrc]);

  return (
    <section ref={sectionRef} data-ready="true" className="group/collage mx-auto max-w-7xl px-6 py-16 lg:px-10">
      {/* One box with the Figma proportions. Everything inside is placed in % of it. */}
      <div className="relative mx-auto aspect-[4/3] w-full max-w-5xl">
        {/* Double arch outline, at the back. It stays still. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 400"
          fill="none"
          preserveAspectRatio="none"
          className="absolute top-[2%] left-[8%] h-[90%] w-[30%] text-terracotta/15"
        >
          <path d="M12 400V100a88 88 0 0 1 176 0v300" stroke="currentColor" strokeWidth="6" />
          <path d="M48 400V112a52 52 0 0 1 104 0v288" stroke="currentColor" strokeWidth="6" />
        </svg>

        {/* ART logo in the marked area: on desktop it starts left of the box and is almost as wide. */}
        <div
          data-collage-art
          className="absolute top-[55%] left-0 aspect-[3/1] w-[85%] lg:-left-[22%] lg:w-[95%]"
        >
          <MediaFrame image={content.artImage} label="ARTRIUM sculpture" tone="warm" className="h-full w-full" />
        </div>

        {/* Fan of cards, in front. */}
        <div className="absolute top-[4%] left-[31%] h-[90%] w-[67%]">
          {content.images.slice(0, places.length).map((item, index) => (
            <button
              key={index}
              type="button"
              data-collage-card
              disabled={!item.image}
              onClick={() => setOpenIndex(index)}
              aria-label={`Open collage image ${index + 1}`}
              className={cn(
                "absolute aspect-[4/3] w-[82%] cursor-zoom-in overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/80",
                // No hover or click while the photos are still dropping.
                "pointer-events-none group-data-[ready=true]/collage:pointer-events-auto",
                // Pop out: to the front, lift, grow, deeper shadow. Only these properties are
                // transitioned; GSAP's `transform` is not, so the drop never lags.
                "motion-safe:transition-[translate,scale,box-shadow] motion-safe:duration-300 motion-safe:ease-out",
                "hover:z-10 hover:-translate-y-3 hover:scale-[1.06] hover:shadow-[0_30px_60px_rgba(0,0,0,0.35)]",
                "focus-visible:z-10 focus-visible:scale-[1.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta",
                places[index],
              )}
            >
              <MediaFrame
                image={item.image}
                label={`Collage card ${index + 1}`}
                className="h-full w-full"
                tone={tones[index] ?? "light"}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Full-size view. ::backdrop blurs and darkens the page; a click on it closes the dialog. */}
      <dialog
        ref={dialogRef}
        onClose={() => setOpenIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className={cn(
          "m-auto max-h-none max-w-none overflow-visible bg-transparent p-0",
          "backdrop:bg-black/40 backdrop:backdrop-blur-md",
          // Zoom-in when it opens.
          "transition-[opacity,scale] duration-300 ease-out starting:open:scale-90 starting:open:opacity-0",
        )}
      >
        {openIndex !== null && openSrc && (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={openSrc}
              alt={`Collage image ${openIndex + 1}`}
              className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="absolute -top-4 -right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-ink shadow-lg"
            >
              ×
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}