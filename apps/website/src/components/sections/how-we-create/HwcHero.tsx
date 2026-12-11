import type { SectionData } from "@artrium/shared";
import type { CSSProperties } from "react";
import { MediaFrame } from "@/components/media/MediaFrame";
import { ModelFrame } from "@/components/three/ModelFrame";
import { mediaUrl } from "@/lib/media";
import { CurvedCarouselFrame } from "@/components/three/CurvedCarouselFrame";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"hwc.hero"> };

// Fades the 3D model's frame out on all four sides, so the model melts into the page instead of sitting in a box.
const FADE =
  "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 88%, transparent)";
const FADE_EDGES: CSSProperties = {
  maskImage: FADE,
  WebkitMaskImage: FADE,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};

// Figma (1440 frame, sizes in vw = px / 14.4): model 896×1344 at x 272, y 87; circle 617 at x 67, y 1020;
// themes at x 64, y 259; heading at y 620; right text at x 1289, y 591 with its line at x 1258; strip from y 1630.
// On desktop, widths and text use the screen width (--u: 1vw), so the hero always fills the width. Heights and top
// positions use --uy, which also shrinks on wide, short screens (16:9 and wider), so the model and the heading are
// on the first screen there too. On a 16:10 or squarer screen --uy and --u are the same.
export function HwcHero({ content }: Props) {
  const modelSrc = mediaUrl(content.model);

  return (
    <section className="relative px-6 pt-[calc(var(--header-h)+0.5rem)] pb-16 lg:h-[calc(var(--uy)*145)] lg:p-0 lg:[--u:1vw] lg:[--uy:min(1vw,1.6svh)]">
      <span
        aria-hidden="true"
        className="absolute hidden rounded-full bg-gradient-to-r from-terracotta via-terracotta/40 to-transparent lg:top-[calc(var(--uy)*70.8)] lg:left-[calc(var(--u)*4.65)] lg:block lg:size-[calc(var(--uy)*42.85)]"
      />

      <div
        className="relative h-[min(60vh,85vw)] lg:absolute lg:top-[calc(var(--uy)*6.04)] lg:left-[calc(var(--u)*18.89)] lg:h-[calc(var(--uy)*93.33)] lg:w-[calc(var(--u)*62.22)]"
        style={modelSrc ? FADE_EDGES : undefined}
      >
        {modelSrc ? (
          <ModelFrame
            url={modelSrc}
            label="3D model of the studio's building"
            className="h-full w-full"
          />
        ) : (
          <MediaFrame
            image={content.heroImage}
            label="Hero image"
            className="h-full w-full rounded-none"
            tone="light"
          />
        )}
      </div>

      <ul className="font-body mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs tracking-[0.12em] text-ink/70 uppercase lg:absolute lg:block lg:text-ink ...">
        {content.themes.map((theme, index) => (
          <li key={index}>
            <Rise delay={index * 0.08}>{theme.label}</Rise>
          </li>
        ))}
      </ul>

      <div className="mt-10 lg:absolute lg:top-[calc(var(--uy)*42.6)] lg:left-[calc(var(--u)*4.65)] lg:mt-0">
        <h1 className="font-body text-4xl leading-[1.4] tracking-[0.08em] uppercase lg:w-[calc(var(--u)*13)] lg:text-[calc(var(--u)*2.78)]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={0.3 + index * 0.1}>
              {line}
            </Rise>
          ))}
        </h1>
        <p className="font-body mt-1 text-base tracking-[0.12em] uppercase lg:mt-0 lg:w-min lg:text-[calc(var(--u)*1.67)] lg:leading-[2]">
          <Rise delay={0.6}>{content.tagline}</Rise>
        </p>
      </div>

      <div className="hidden border-l-2 border-[#aa4424] pl-6 lg:absolute lg:top-[calc(var(--uy)*38.9)] lg:left-[calc(var(--u)*87.36)] lg:mt-0 lg:flex lg:h-[calc(var(--uy)*18.2)] lg:items-center lg:pl-[calc(var(--u)*2.08)]">
        <p className="font-body w-min text-lg tracking-[0.12em] uppercase lg:text-[calc(var(--u)*1.67)] lg:leading-[2]">
          {content.tagline}
        </p>
      </div>

      <CurvedCarouselFrame
        urls={content.strip.map((item) => mediaUrl(item.image))}
        label="Selected spaces by Artrium Studio"
        className="hidden aspect-[15/4] w-full lg:absolute lg:top-[calc(var(--uy)*110)] lg:left-0 lg:block"
      />
      {/* Phones and upright tablets: big 2:3 photos that keep drifting sideways (hwc-strip in globals.css).
          The list is drawn twice so the loop never shows a gap; screen readers skip the second copy. */}
      <div className="hwc-strip -mx-6 mt-10 overflow-hidden lg:hidden">
        <div className="hwc-strip-track flex w-max">
          {[...content.strip, ...content.strip].map((item, index) => (
            <div key={index} className="shrink-0 pr-3" aria-hidden={index >= content.strip.length || undefined}>
              <MediaFrame
                image={item.image}
                label={item.label || `Selected space ${(index % content.strip.length) + 1}`}
                className="aspect-[2/3] w-[80vw] rounded-xl md:w-[45vw]"
                tone={index % 2 === 0 ? "warm" : "light"}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
