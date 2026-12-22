"use client";

import type { SectionData } from "@artrium/shared";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { addLogoAssembly, ArtriumBrokenLogo } from "@/components/artrium-broken-logo/ArtriumBrokenLogo";
import { Lightbox } from "@/components/media/Lightbox";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  content: SectionData<"hwc.collage">;
  /** Logo on the back of an opened photo (Global → Header in the admin); the word ARTRIUM when empty. */
  cardLogo?: string | null;
};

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
// The arch drop, the logo's pieces and the R filling with colour come before the four photos, so the pin is long.
const PIN_LENGTH = "+=250%";

// Closing collage before the footer. While the section is pinned, the scroll brings the
// ARTRIUM logo together piece by piece, then drops each photo with a pause after it. Once all have landed, a photo pops on
// hover and opens large on click, flipping out as a printed photo.
export function CollageCta({ content, cardLogo }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState<{ index: number; origin: HTMLElement } | null>(null);

  const openSrc = opened === null ? null : mediaUrl(content.images[opened.index]?.image);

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

          // 1. The double arch drops in from above and bounces to a stop. Hidden until then, so it is never seen
          //    waiting above, over the section before this one.
          const arch = section.querySelector("[data-collage-arch]");
          if (arch) {
            timeline.fromTo(arch, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0);
            timeline.fromTo(arch, { y: () => -window.innerHeight }, { y: 0, duration: 0.9, ease: "bounce.out" }, 0);
          }

          // 2. The logo comes together, one broken piece per stretch of scrolling; the R last, filling with colour.
          const logo = section.querySelector<HTMLElement>("[data-broken-logo]");
          if (logo) addLogoAssembly(timeline, logo, 1.1);

          // 3. Each photo drops after a pause (">+HOLD" = HOLD after the previous drop ends). Back card first.
          section.querySelectorAll<HTMLElement>("[data-collage-card]").forEach((card, index) => {
            timeline.from(
              card,
              { y: -420, rotation: index % 2 === 0 ? -14 : 14, opacity: 0, ease: "power2.out", duration: 1 },
              `>+${HOLD}`,
            );
          });

          // 4. Everything has landed: mark it, then hold the pin a little longer before the page moves on.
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

  return (
    <section ref={sectionRef} data-ready="true" className="group/collage relative mx-auto max-w-7xl px-6 py-16 lg:max-w-none lg:px-10 lg:pt-[var(--header-h)] lg:[--box:min(calc(var(--u)*71),calc((100svh-var(--header-h)-6rem)*4/3),calc((100vw-var(--u)*6)/1.39))]">
      {/* The empty workshop, sketched in pencil, behind everything: the logo is "built" in it. As tall as the screen, so it
          fills the view while the section is pinned. Strong at the sides and almost gone behind the logo, so the logo stands
          out (.workshop-sketch in globals.css). Phones show the part with the wooden arch. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed file from public/, already sized and compressed */}
      <img
        src="/sketches/workshop.webp"
        alt=""
        aria-hidden="true"
        loading="lazy"
        draggable={false}
        className="workshop-sketch pointer-events-none absolute top-1/2 left-1/2 h-[max(100%,100svh)] w-screen max-w-none -translate-x-1/2 -translate-y-1/2 object-cover object-[30%_50%] select-none lg:object-center"
      />

      {/* One box with the Figma proportions. Everything inside is placed in % of it. On desktop the box grows with the
          page unit (71 units = 1024px on a 1440 screen) but never gets taller than the screen under the header, so the
          pinned collage always fits, on 16:9, 16:10, square screens and 4K alike. The logo starts 22% left of the box and
          the photos end 17% right of it (139% in all), so the box is also kept to the screen width / 1.39. Its desktop width
          is --box, set on the section, because the sketch uses it too. */}
      <div className="relative mx-auto aspect-[2/3] w-[min(100%,calc((100svh-var(--header-h)-5rem)*2/3))] max-w-5xl lg:aspect-[4/3] lg:w-[var(--box)] lg:max-w-none">
        {/* Double arch outline, at the back. It drops in first. */}
        <svg
          data-collage-arch
          aria-hidden="true"
          viewBox="0 0 200 400"
          fill="none"
          preserveAspectRatio="none"
          className="absolute top-[2%] left-[8%] h-[90%] w-[30%] text-terracotta/15"
        >
          <path d="M12 400V100a88 88 0 0 1 176 0v300" stroke="currentColor" strokeWidth="6" />
          <path d="M48 400V112a52 52 0 0 1 104 0v288" stroke="currentColor" strokeWidth="6" />
        </svg>

        {/* The ARTRIUM logo, in five pieces that fly in one by one (see addLogoAssembly). On desktop it starts left
            of the box and is almost as wide. */}
        <ArtriumBrokenLogo className="absolute top-[64%] left-0 w-[95%] lg:top-[52%] lg:-left-[22%] lg:w-[95%]" />

        {/* Fan of cards, in front. On desktop it sits up and to the right, past the box's right edge, above "IUM" and
            right of the logo's arch, so the whole logo stays visible. The box itself scales with the screen, so one width
            fits every desktop screen without running off it. */}
        <div className="absolute top-0 left-0 h-[46%] w-full lg:top-0 lg:left-[62%] lg:h-[78%] lg:w-[55%]">
          {content.images.slice(0, places.length).map((item, index) => (
            <button
              key={index}
              type="button"
              data-collage-card
              disabled={!item.image}
              onClick={(event) => setOpened({ index, origin: event.currentTarget })}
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

      {/* Full-size view: the photo flips out of its card as a printed photo (see Lightbox). */}
      <Lightbox
        src={openSrc}
        alt={opened ? `Collage image ${opened.index + 1}` : ""}
        origin={opened?.origin}
        backLogo={cardLogo}
        onClose={() => setOpened(null)}
      />
    </section>
  );
}