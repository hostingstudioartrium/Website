"use client";

import type { SectionData } from "@artrium/shared";
import { Photo } from "@/components/media/Photo";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { useGSAP } from "@gsap/react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, Draggable, InertiaPlugin);

type Props = {
  content: SectionData<"work.arch">;
  /** The header logo, shown in the dome while no picture is popped out. */
  logo: string;
};

// Distance from the wheel's centre to each card's centre, in % of the wheel's width (cqw). The wheel is as wide as
// the stage and its centre sits on the stage's bottom edge, so the cards stand in a round half circle.
const RADIUS = "44cqw";
// How long a popped-out picture stays before it goes back and the wheel turns on.
const SHOW_MS = 3000;
// Fewest places on the wheel. Each card gets one place, so more cards in the admin make the wheel denser. With fewer
// cards than this, they repeat in whole rounds only, so a card and its copy stay on opposite sides of the wheel.
const MIN_SLOTS = 11;
// Seconds for one full turn while the wheel turns by itself.
const SPIN_SECONDS = 60;

// Any angle -> the same angle between -180 and +180 degrees.
const normalise = (degrees: number) => ((((degrees % 360) + 540) % 360) - 180);

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A large wheel of photo cards behind a cream dome; only the top half shows.
// - It turns slowly by itself.
// - Click a picture: the wheel turns it to the top centre and its picture pops out with its text.
// - Click an empty part of the wheel: the picture goes back and the wheel turns on.
// - Grab and flick the wheel: it spins with momentum and stops with a card exactly at the top.
// - With no picture popped out, the dome shows only the logo.
export function WorkArch({ content, logo }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spinRef = useRef<gsap.core.Tween | null>(null);
  const alignRef = useRef<gsap.core.Tween | null>(null);
  const shownRef = useRef<number | null>(null); // same as `shown`, readable inside GSAP callbacks

  const [shown, setShownState] = useState<number | null>(null); // card whose picture is popped out

  const setShown = (index: number | null) => {
    shownRef.current = index;
    setShownState(index);
  };

  const cards = content.cards;
  const slotCount = cards.length === 0 ? 0 : Math.ceil(MIN_SLOTS / cards.length) * cards.length;
  const slots = Array.from({ length: slotCount }, (_, i) => cards[i % cards.length]!);
  const step = 360 / Math.max(slots.length, 1); // degrees between cards

  const featured = shown === null ? undefined : slots[shown];

  const currentRotation = () => Number(gsap.getProperty(wheelRef.current, "rotation")) || 0;

  // contextSafe: tweens made in event handlers are cleaned up when the component unmounts.
  const { contextSafe } = useGSAP({ scope: sectionRef });

  // A fresh endless spin from wherever the wheel is now, so restarting never jumps.
  const startSpin = contextSafe(() => {
    spinRef.current?.kill();
    if (reducedMotion()) return;
    spinRef.current = gsap.to(wheelRef.current, {
      rotation: currentRotation() + 360,
      duration: SPIN_SECONDS,
      ease: "none",
      repeat: -1,
    });
  });

  // Turn card `index` to the top centre by the shorter way, then pop it out.
  const alignTo = contextSafe((index: number) => {
    spinRef.current?.kill();
    alignRef.current?.kill();
    setShown(null); // the previous picture goes back while the wheel turns

    const rotation = currentRotation();
    // Card i sits at (i * step + rotation) degrees; 0 is the top centre.
    const offset = normalise(-index * step - rotation);

    alignRef.current = gsap.to(wheelRef.current, {
      rotation: rotation + offset,
      // Longer turns take a little longer, so every turn feels the same speed.
      duration: reducedMotion() ? 0 : 0.2 + (Math.abs(offset) / 180) * 0.4,
      ease: "power3.inOut",
      onComplete: () => setShown(index),
    });
  });

  // Draggable handles both: a drag spins the wheel by hand, a click (press without moving) picks a card.
  useGSAP(
    () => {
      const [drag] = Draggable.create(wheelRef.current, {
        type: "rotation",
        inertia: true,
        // Stop on a multiple of the card angle: exactly when a card stands at the top centre.
        snap: (value: number) => Math.round(value / step) * step,
        onPress: () => {
          // Hold the wheel still while the button is down.
          spinRef.current?.kill();
          alignRef.current?.kill();
        },
        onDragStart: () => setShown(null), // a real drag: put the picture back
        onThrowComplete: () => startSpin(), // finished coasting
        onClick: (event: Event) => {
          const card = (event.target as Element | null)?.closest<HTMLElement>("[data-card]");
          if (!card) {
            // Clicked an empty part of the wheel: put the picture back and turn on.
            setShown(null);
            startSpin();
            return;
          }
          const index = Number(card.dataset.card);
          if (index !== shownRef.current) alignTo(index);
        },
      });

      startSpin();
      return () => drag?.kill();
    },
    { scope: sectionRef, dependencies: [step] },
  );

  // Which card lies on top where cards overlap: every card covers the one to its left, the same all along the arch.
  // In page order the same would hold, except where the last card meets the first: that card would sit in front of
  // both its neighbours. So the order is counted by where a card is now, starting from the bottom of the wheel, where
  // the stage cuts the wheel off and the one break in the order cannot be seen. Checked every frame, as the wheel
  // turns by itself, by hand and when a card is picked.
  useGSAP(
    () => {
      const layer = () => {
        const rotation = currentRotation();
        cardRefs.current.forEach((card, index) => {
          if (!card) return;
          // -180 (bottom, left side) up to +180 (bottom, right side), through 0 at the top centre.
          const z = String(Math.round((normalise(index * step + rotation) + 180) * 5));
          if (card.style.zIndex !== z) card.style.zIndex = z;
        });
      };
      layer();
      gsap.ticker.add(layer);
      return () => gsap.ticker.remove(layer);
    },
    { scope: sectionRef, dependencies: [step] },
  );

  // A popped-out picture goes back after a few seconds and the wheel turns on.
  useEffect(() => {
    if (shown === null) return;
    const timer = window.setTimeout(() => {
      setShown(null);
      startSpin();
    }, SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [shown, startSpin]);

  // The flight: start the pop-out where the card is on the wheel (same place, tilt and size)
  // and animate it to its own place at the top centre, upright and larger.
  useGSAP(
    () => {
      if (shown === null || reducedMotion()) return;
      const pop = popRef.current;
      const card = cardRefs.current[shown];
      if (!pop || !card) return;

      const to = pop.getBoundingClientRect();
      const from = card.getBoundingClientRect(); // centre of a turned box is still the card's centre

      gsap.fromTo(
        pop,
        {
          x: from.left + from.width / 2 - (to.left + to.width / 2),
          y: from.top + from.height / 2 - (to.top + to.height / 2),
          rotation: normalise(shown * step + currentRotation()),
          scale: card.offsetWidth / pop.offsetWidth,
        },
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.3, ease: "power3.out" },
      );
    },
    { scope: sectionRef, dependencies: [shown] },
  );

  return (
    // pb-0: the orange statement band that follows sits directly under the dome.
    // overflow-clip: the lower half of the wheel is hidden by the clip-path below, but a clip-path keeps its space.
    // Without this, that hidden half makes the page longer and leaves an empty band under the footer.
    <section ref={sectionRef} className="overflow-clip pt-16 pb-0 lg:pt-[calc(var(--u)*6)]">
      {/* The stage: the top half of the wheel. It clips only top and bottom, so cards run out to the screen edges.
          Desktop: 25:14, and never taller than the screen under the header (max-w = that height x 25/14), so the
          dome and its text are always on screen. The cards reach 57% of the stage's width to each side of its middle, so
          max-w 80vw keeps free space between them and the screen's edges. Phones: square, taller, for a bigger wheel and the popped picture with its tag. */}
      <div className="@container relative mx-auto aspect-square w-full [clip-path:inset(-60%_-20%_0_-20%)] lg:aspect-[25/14] lg:max-w-[min(110rem,calc((100svh-var(--header-h)-4rem)*25/14),80vw)]">
        {/* The wheel: a square as wide as the stage, its centre on the stage's bottom edge (the stage is 56cqw tall,
            the wheel's centre 50cqw below its top, so top = 6cqw). GSAP turns it; Draggable lets the visitor spin it
            by hand or click a card. */}
        <div ref={wheelRef} className="@container absolute top-[25cqw] left-[-25%] aspect-square w-[150%] cursor-grab active:cursor-grabbing lg:top-[6cqw] lg:left-0 lg:w-full">
          {slots.map((card, index) => (
            <div
              key={index}
              data-card={index}
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              className={cn(
                "absolute top-1/2 left-1/2 aspect-[3/4] w-[25cqw] lg:aspect-[4/5] lg:w-[20cqw] -translate-x-1/2 -translate-y-1/2 cursor-pointer overflow-hidden rounded-[1.4cqw] shadow-xl select-none",
                "transition-opacity duration-300",
                // The popped card's slot empties, so it does not show behind the pop-out.
                index === shown && "opacity-0",
              )}
              // Centred on the wheel, turned to its angle and pushed out to the rim.
              style={{ transform: `rotate(${index * step}deg) translateY(-${RADIUS})` }}
            >
              <MediaFrame
                image={card.image}
                label={card.title || `Arch card ${index + 1}`}
                tone={index % 2 === 0 ? "warm" : "dark"}
                className="pointer-events-none h-full w-full rounded-none"
              />
            </div>
          ))}
        </div>

        {/* The cream dome: a half circle on the stage's bottom edge, with the same centre as the wheel, covering the
            cards' inner ends. It does not turn, and lets clicks through to the wheel. */}
        <div className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex h-[43.5cqw] w-[87cqw] -translate-x-1/2 flex-col items-center justify-start rounded-t-full bg-cream px-[16cqw] pt-[9cqw] text-center lg:h-[37cqw] lg:w-[74cqw] lg:px-[13cqw] lg:pt-[11cqw]">
          {/* The section's heading and text, and a popped-out card's text, share one spot (same grid cell) and
              cross-fade: the heading while nothing is popped out, the card's text while a picture is out. */}
          <div className="grid w-full place-items-center">
            <div
              aria-hidden={featured ? true : undefined}
              className={cn("[grid-area:1/1] transition-opacity duration-300", featured ? "opacity-0" : "opacity-100")}
            >
              {/* The ARTRIUM logo from the header. The section's heading stays as its text for screen readers. */}
              <h2>
                <span className="sr-only">{content.heading}</span>
                <Photo src={logo} alt="ARTRIUM Studio" className="mx-auto h-auto w-[40cqw] lg:w-[24cqw]" />
              </h2>
            </div>

            {/* aria-live: screen readers announce the card's text when it appears. */}
            <div
              aria-live="polite"
              className={cn("[grid-area:1/1] hidden transition-opacity duration-300 lg:block", featured ? "opacity-100" : "opacity-0")}
            >
              {featured && (
                <>
                  <h3 className="text-[clamp(0.7rem,3.2cqw,3.6rem)] leading-[1.15] font-semibold tracking-[0.06em] uppercase">
                    {featured.title}
                  </h3>
                  <p className="mt-[2.5cqw] hidden text-[clamp(0.75rem,1.9cqw,1.8rem)] md:block leading-relaxed tracking-[0.1em] uppercase">
                    {featured.description}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* The pop-out at the top centre, above the dome: upright and bigger than the cards. Centred with `left`,
            not a translate class, because GSAP's x/y would cancel a translate class. key={shown} rebuilds it for each
            card. Phones: 46% of the stage wide, with a tag under the picture that carries its title and text. */}
        {featured && (
          <div
            key={shown}
            ref={popRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-[calc(50%-23cqw)] z-20 w-[46cqw] lg:top-[-5cqw] lg:left-[calc(50%-12cqw)] lg:w-[24cqw]"
          >
            <div className="aspect-[3/4] overflow-hidden rounded-[1.5cqw] lg:aspect-[4/5] shadow-2xl lg:rounded-[0.4cqw]">
              <MediaFrame image={featured.image} label="" tone="warm" className="h-full w-full rounded-none" />
            </div>
            {/* The tag: tied to the picture by a short string, like a label on a gift. Phones only. */}
            <div className="flex flex-col items-center lg:hidden">
              <span aria-hidden="true" className="h-[3cqw] w-px bg-terracotta" />
              <div className="relative w-[92%] rounded-[1.5cqw] border border-terracotta/30 bg-cream px-[3.5cqw] pt-[3.5cqw] pb-[3cqw] text-center shadow-lg">
                {/* The tag's hole, where the string is tied. */}
                <span aria-hidden="true" className="absolute top-[1.2cqw] left-1/2 size-[1.6cqw] -translate-x-1/2 rounded-full border border-terracotta/60" />
                <p className="text-[3.4cqw] leading-tight font-semibold tracking-[0.06em] uppercase">{featured.title}</p>
                {featured.description && (
                  <p className="mt-[1.5cqw] line-clamp-3 text-[2.8cqw] leading-snug tracking-[0.04em] text-ink/75">
                    {featured.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
