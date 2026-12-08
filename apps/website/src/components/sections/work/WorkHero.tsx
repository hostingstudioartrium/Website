"use client";

import type { SectionData } from "@artrium/shared";
import { useState } from "react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";

type Props = { content: SectionData<"work.hero"> };

type Side = "left" | "right";

// One photo split down the middle: one half in colour, the other in black and white.
// Clicking the black-and-white half fades it into colour and the other half to black and white.
// The line always stays at 50%.
export function WorkHero({ content }: Props) {
  const [colourSide, setColourSide] = useState<Side>("right");

  return (
    // Figma (1440 frame): the photo is 1313×996, 62px from each side.
    <section className="px-4 pt-28 lg:px-[4.3vw] lg:pt-36">
      <div className="relative h-[32rem] overflow-hidden select-none lg:h-[69.2vw]">
        {/* Bottom layer: the photo in colour, full width. */}
        <div className="absolute inset-0">
          <MediaFrame image={content.image} label="Interior by Artrium Studio" className="h-full w-full" tone="warm" />
        </div>

        {/* Black-and-white copy over the LEFT half. Visible while the right half is the colour one. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 grayscale [clip-path:inset(0_50%_0_0)]",
            "motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-out",
            colourSide === "right" ? "opacity-100" : "opacity-0",
          )}
        >
          <MediaFrame image={content.image} label="" className="h-full w-full" tone="dark" />
        </div>

        {/* Black-and-white copy over the RIGHT half. Visible while the left half is the colour one. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 grayscale [clip-path:inset(0_0_0_50%)]",
            "motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-out",
            colourSide === "left" ? "opacity-100" : "opacity-0",
          )}
        >
          <MediaFrame image={content.image} label="" className="h-full w-full" tone="dark" />
        </div>

        {/* The fixed line down the middle. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/70" />

        {/* Light shade so the white text stays readable over the photo. */}
        <div className="pointer-events-none absolute inset-0 bg-black/25" aria-hidden="true" />

        {/* Two invisible click areas, one per half. Clicking a half makes it the colour one. */}
        {(["left", "right"] as const).map((side) => (
          <button
            key={side}
            type="button"
            onClick={() => setColourSide(side)}
            aria-pressed={colourSide === side}
            aria-label={`Show the ${side} half in colour`}
            className={cn(
              "absolute inset-y-0 w-1/2 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
              side === "left" ? "left-0" : "right-0",
              // Pointer cursor only on the half that can still change.
              colourSide === side ? "cursor-default" : "cursor-pointer",
            )}
          />
        ))}

        {/* Text: not clickable, so clicks pass through to the halves underneath. */}
        <h1 className="font-display pointer-events-none absolute top-10 left-10 max-w-xs text-3xl leading-tight text-white uppercase whitespace-pre-line lg:top-16 lg:left-16 lg:text-4xl">
          {content.headline}
        </h1>

        <div className="pointer-events-none absolute inset-x-6 bottom-10 text-center text-white lg:inset-x-auto lg:right-12 lg:bottom-14 lg:left-1/2 lg:-translate-x-1/2">
          <p className="font-display text-4xl leading-[1.05] uppercase whitespace-pre-line lg:text-5xl">{content.statement}</p>
          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed tracking-[0.25em] uppercase">{content.subline}</p>
        </div>
      </div>
    </section>
  );
}
