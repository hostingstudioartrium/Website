"use client";

import type { SectionData } from "@artrium/shared";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { useGSAP } from "@gsap/react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, Draggable, InertiaPlugin);

type Props = { content: SectionData<"work.arch"> };

// Distance from the wheel's centre to each card's centre, in % of the wheel's width (cqw). The wheel is 160% as
// wide as the stage and its centre sits well below the stage, so the visible arc is flat.
const RADIUS = "40.6cqw";
// How long a popped-out picture stays before it goes back and the wheel turns on.
const SHOW_MS = 3000;
// Places on the wheel. With fewer cards than this they repeat, so the gaps stay small on the large wheel; a card
// and its copy are always more than a screen apart.
const MIN_SLOTS = 18;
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
export function WorkArch({ content }: Props) {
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
  const slots = cards.length === 0 ? [] : Array.from({ length: Math.max(cards.length, MIN_SLOTS) }, (_, i) => cards[i % cards.length]!);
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
      duration: reducedMotion() ? 0 : 0.35 + (Math.abs(offset) / 180) * 0.8,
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
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.45, ease: "power3.out" },
      );
    },
    { scope: sectionRef, dependencies: [shown] },
  );

  return (
    // pb-0: the orange statement band that follows sits directly under the dome, as in Figma.
    <section ref={sectionRef} className="overflow-hidden pt-16 pb-0">
      {/* The stage shows the top of the wheel. It clips only top and bottom, so cards run out to the screen edges.
          max-w keeps it at most about 95% of the screen tall. */}
      <div className="@container relative mx-auto aspect-[25/14] w-full max-w-[min(110rem,170svh)] [overflow:visible_clip]">
        {/* The wheel: a square 160% as wide as the stage, its centre well below the stage, so the arc is flat.
            GSAP turns it; Draggable lets the visitor spin it by hand or click a card. */}
        <div ref={wheelRef} className="@container absolute top-0 left-[-30%] aspect-square w-[160%] cursor-grab active:cursor-grabbing">
          {slots.map((card, index) => (
            <div
              key={index}
              data-card={index}
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              className={cn(
                "absolute top-1/2 left-1/2 aspect-[3/4] w-[11.9cqw] -translate-x-1/2 -translate-y-1/2 cursor-pointer overflow-hidden rounded-[1cqw] shadow-xl select-none",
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

        {/* The cream dome: the top of a circle with the same centre as the wheel (80cqw below the stage's top), so it
            follows the cards' flat arc. It does not turn, and lets clicks through to the wheel. */}
        <div className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex h-[26cqw] w-[88cqw] -translate-x-1/2 flex-col items-center justify-start bg-cream px-[22cqw] pt-[5cqw] text-center [clip-path:circle(50cqw_at_50%_50cqw)]">
          {/* Section heading for screen readers and search engines only; the dome shows the logo instead. */}
          <h2 className="sr-only">{content.heading}</h2>

          {/* Logo and card text share one spot (same grid cell) and cross-fade:
              the logo while nothing is popped out, the card's text while a picture is out. */}
          <div className="grid w-full place-items-center">
            <div
              aria-hidden={featured ? true : undefined}
              className={cn(
                "[grid-area:1/1] transition-opacity duration-300",
                featured ? "opacity-0" : "opacity-100",
              )}
            >
              {content.logo ? (
                <MediaFrame
                  image={content.logo}
                  label="ARTRIUM Studio"
                  className="h-[8cqw] w-[22cqw] rounded-none bg-transparent [&_img]:object-contain"
                />
              ) : (
                <span className="flex flex-col items-center leading-none">
                  <span className="font-display text-[clamp(2rem,4.5cqw,5rem)] font-semibold tracking-wide text-terracotta">
                    ARTRIUM
                  </span>
                  <span className="mt-[0.8cqw] text-[clamp(0.6rem,1cqw,1.1rem)] tracking-[0.35em] text-muted">STUDIO</span>
                </span>
              )}
            </div>

            {/* aria-live: screen readers announce the card's text when it appears. */}
            <div
              aria-live="polite"
              className={cn(
                "[grid-area:1/1] transition-opacity duration-300",
                featured ? "opacity-100" : "opacity-0",
              )}
            >
              {featured && (
                <>
                  <h3 className="text-[clamp(1rem,2cqw,2.25rem)] leading-tight font-semibold tracking-[0.2em] uppercase">
                    {featured.title}
                  </h3>
                  <p className="mt-[1.5cqw] text-[clamp(0.75rem,0.9cqw,1rem)] leading-relaxed tracking-[0.2em] text-muted uppercase">
                    {featured.description}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* The pop-out at the top centre, above the dome. Centred with `left`, not a translate class,
            because GSAP's x/y would cancel a translate class. key={shown} rebuilds it for each card. */}
        {featured && (
          <div
            key={shown}
            ref={popRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[3%] left-[calc(50%-11cqw)] z-20 aspect-[4/5] w-[22cqw] overflow-hidden rounded-[1.6cqw] shadow-2xl"
          >
            <MediaFrame image={featured.image} label="" tone="warm" className="h-full w-full rounded-none" />
          </div>
        )}
      </div>
    </section>
  );
}