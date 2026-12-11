"use client";

import type { SectionData } from "@artrium/shared";
import { useState } from "react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";

type Props = { content: SectionData<"work.hero"> };

type Side = "left" | "right";

// One photo split down the middle: one half in colour, the other as a blueprint.
// Pointing at the blueprint half (or tapping it on a touch screen) fades it into colour and turns the other half
// into the blueprint. The line always stays at 50%.
export function WorkHero({ content }: Props) {
  const [colourSide, setColourSide] = useState<Side>("right");

  return (
    // Figma (1440 frame): the photo is 1313×996, 62px from each side.
    <section className="px-4 pt-28 lg:px-[calc(var(--u)*4.3)] lg:pt-36">
      <div className="relative h-[32rem] overflow-hidden select-none lg:h-[calc(var(--u)*69.2)]">
        {/* Bottom layer: the photo in colour, full width. */}
        <div className="absolute inset-0">
          <MediaFrame image={content.image} label="Interior by Artrium Studio" className="h-full w-full" tone="warm" />
        </div>

        {/* Blueprint copies over each half; each shows while the other half is the colour one. They sweep sideways,
            so the colour flows out from the middle line towards the side being pointed at, the blueprint following. */}
        {(["left", "right"] as const).map((side) => (
          <div
            key={side}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 isolate",
              "motion-safe:transition-[clip-path,opacity] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.65,0,0.35,1)]",
              side === "left"
                ? colourSide === side
                  ? "[clip-path:inset(0_100%_0_0)] opacity-0"
                  : "[clip-path:inset(0_50%_0_0)] opacity-100"
                : colourSide === side
                  ? "[clip-path:inset(0_0_0_100%)] opacity-0"
                  : "[clip-path:inset(0_0_0_50%)] opacity-100",
            )}
          >
            <Blueprint image={content.image} />
          </div>
        ))}

        {/* The fixed line down the middle. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/70" />

        {/* Shade behind the text only, top and bottom, so the white words read over pale sky and floor alike. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_45%_30%_at_0%_0%,rgb(16_14_13/0.55),transparent),linear-gradient(to_bottom,rgb(16_14_13/0.55)_0%,rgb(16_14_13/0.15)_28%,transparent_45%,transparent_52%,rgb(16_14_13/0.35)_68%,rgb(16_14_13/0.75)_100%)]"
        />

        {/* Two invisible areas, one per half. Pointing at a half (or tapping or clicking it) makes it the colour one. */}
        {(["left", "right"] as const).map((side) => (
          <button
            key={side}
            type="button"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" || event.pointerType === "pen") setColourSide(side);
            }}
            onClick={() => setColourSide(side)}
            aria-pressed={colourSide === side}
            aria-label={`Show the ${side} half in colour`}
            className={cn(
              "absolute inset-y-0 w-1/2 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
              side === "left" ? "left-0" : "right-0",
              "cursor-default",
            )}
          />
        ))}

        {/* Text: not clickable, so clicks pass through to the halves underneath. */}
        <h1 className="font-display pointer-events-none absolute top-10 left-10 max-w-xs text-3xl leading-tight text-white uppercase whitespace-pre-line [text-shadow:0_2px_14px_rgb(0_0_0/0.55)] lg:top-16 lg:left-16 lg:text-4xl">
          {content.headline}
        </h1>

        <div className="pointer-events-none absolute inset-x-6 bottom-10 text-center text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.6)] lg:inset-x-auto lg:right-12 lg:bottom-14 lg:left-1/2 lg:-translate-x-1/2">
          <p className="font-display text-4xl leading-[1.05] uppercase whitespace-pre-line lg:text-5xl">{content.statement}</p>
          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed font-medium tracking-[0.25em] uppercase">{content.subline}</p>
        </div>
      </div>
    </section>
  );
}

// The photo as a blueprint: inverted to grey (dark edges become light lines), washed in blueprint blue (the screen
// blend keeps the light lines and turns the dark ground blue), with a faint drafting grid on top.
function Blueprint({ image }: { image: string | null }) {
  return (
    <div className="absolute inset-0 bg-[#0f3d75]">
      <div className="absolute inset-0 [filter:grayscale(1)_invert(1)_contrast(2.2)_brightness(0.9)]">
        <MediaFrame image={image} label="" className="h-full w-full" tone="dark" />
      </div>
      <div className="absolute inset-0 bg-[#123f7a] mix-blend-screen" />
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 255 255 / 0.16) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.16) 1px, transparent 1px), linear-gradient(rgb(255 255 255 / 0.07) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.07) 1px, transparent 1px)",
          backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
        }}
      />
    </div>
  );
}
