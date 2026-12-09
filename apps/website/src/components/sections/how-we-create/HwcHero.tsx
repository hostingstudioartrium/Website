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
export function HwcHero({ content }: Props) {
  const modelSrc = mediaUrl(content.model);

  return (
    <section className="relative px-6 pt-28 pb-16 lg:h-[145vw] lg:p-0">
      <span
        aria-hidden="true"
        className="absolute hidden rounded-full bg-gradient-to-r from-terracotta via-terracotta/40 to-transparent lg:top-[70.8vw] lg:left-[4.65vw] lg:block lg:size-[42.85vw]"
      />

      <div
        className="relative h-[70vh] lg:absolute lg:top-[6.04vw] lg:left-[18.89vw] lg:h-[93.33vw] lg:w-[62.22vw]"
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

      <ul className="font-body mt-10 space-y-2 text-sm tracking-[0.12em] uppercase lg:absolute lg:top-[17.6vw] lg:left-[4.44vw] lg:mt-0 lg:space-y-0 lg:text-[1.39vw] lg:leading-[2]">
        {content.themes.map((theme, index) => (
          <li key={index}>
            <Rise delay={index * 0.08}>{theme.label}</Rise>
          </li>
        ))}
      </ul>

      <div className="mt-10 lg:absolute lg:top-[42.6vw] lg:left-[4.65vw] lg:mt-0">
        <h1 className="font-body text-4xl leading-[1.4] tracking-[0.08em] uppercase lg:w-[13vw] lg:text-[2.78vw]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={0.3 + index * 0.1}>
              {line}
            </Rise>
          ))}
        </h1>
        <p className="font-body w-min text-lg tracking-[0.12em] uppercase lg:text-[1.67vw] lg:leading-[2]">
          <Rise delay={0.6}>{content.tagline}</Rise>
        </p>
      </div>

      <div className="mt-10 border-l-2 border-[#aa4424] pl-6 lg:absolute lg:top-[38.9vw] lg:left-[87.36vw] lg:mt-0 lg:flex lg:h-[18.2vw] lg:items-center lg:pl-[2.08vw]">
        <p className="font-body w-min text-lg tracking-[0.12em] uppercase lg:text-[1.67vw] lg:leading-[2]">
          {content.tagline}
        </p>
      </div>

      <CurvedCarouselFrame
        urls={content.strip.map((item) => mediaUrl(item.image))}
        label="Selected spaces by Artrium Studio"
        className="mt-16 aspect-[15/4] w-full lg:absolute lg:top-[110vw] lg:left-0 lg:mt-0"
      />
    </section>
  );
}
