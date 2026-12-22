import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import FlatGallery from "@/components/media/FlatGallery";
import { galleryPhotos } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { CurvedCarouselFrame } from "@/components/three/CurvedCarouselFrame";
import { FrameWaves, HeroWaves } from "@/components/sections/how-we-create/HeroWaves";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"hwc.hero"> };

// The thin orange line beside the themes and the tagline. It is as tall as the text next to it.
const LINE = "absolute inset-y-0 w-[3px] rounded-full bg-gradient-to-b from-[#e08a5e] via-[#cf5f34] to-[#e08a5e]";

// First screen, from the design: soft waves behind everything, the themes and the heading on the left, the gallery in a
// white frame in the middle, the tagline on the right, with a thin orange line beside the themes and the tagline.
// Its unit is --g (1/100 of the width; smaller on flat screens, so it always fits one screen). Left and right places
// use --u (the width). Below it, the carousel keeps its own place, measured in --uy.
export function HwcHero({ content }: Props) {
  return (
    <section className="relative isolate flex flex-col px-6 pt-[calc(var(--header-h)+0.5rem)] pb-16 lg:block lg:h-[calc(var(--uy)*108)] lg:p-0 lg:[--g:min(1vw,2.05svh)] lg:[--u:1vw] lg:[--uy:min(1vw,1.6svh)]">
      {/* The waves cover the first screen and fade out before the carousel. */}
      <HeroWaves className="pointer-events-none absolute top-0 left-0 -z-10 h-svh w-[260vw] max-w-none [mask-image:linear-gradient(to_bottom,black_82%,transparent)] lg:h-[min(100svh,calc(var(--uy)*64))] lg:w-full" />

      <div className="order-2 mx-auto mt-10 w-full min-w-0 lg:absolute lg:top-[calc(var(--header-h)+var(--g)*1.7)] lg:left-1/2 lg:mx-0 lg:mt-0 lg:w-[calc(var(--g)*52.6)] lg:-translate-x-1/2">
        <FlatGallery photos={galleryPhotos(content.gallery)} backdrop={<FrameWaves className="h-full w-full" />} className="w-full" />
      </div>

      <ul className="font-body order-3 mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm tracking-[0.12em] text-ink/70 uppercase lg:absolute lg:top-[calc(var(--header-h)+var(--g)*3.9)] lg:left-[calc(var(--u)*4)] lg:block lg:pl-[calc(var(--g)*1.25)] lg:text-[calc(var(--g)*1.36)] lg:leading-[1.65] lg:text-ink">
        <li aria-hidden="true" className={`${LINE} hidden lg:left-0 lg:block`} />
        {content.themes.map((theme, index) => (
          <li key={index}>
            <Rise delay={index * 0.08}>{theme.label}</Rise>
          </li>
        ))}
      </ul>

      <div className="order-1 mt-10 lg:absolute lg:top-[calc(var(--header-h)+var(--g)*20.6)] lg:left-[calc(var(--u)*4.3)] lg:mt-0">
        <h1 className="font-display text-5xl leading-none font-medium uppercase lg:w-min lg:text-[calc(var(--g)*4.1)] lg:leading-[0.95]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={0.3 + index * 0.1}>
              {line}
            </Rise>
          ))}
        </h1>
        <p className="font-body mt-3 text-sm tracking-[0.14em] uppercase lg:mt-[calc(var(--g)*1.5)] lg:w-[calc(var(--g)*17)] lg:text-[calc(var(--g)*1.05)] lg:leading-[1.7]">
          <Rise delay={0.6}>{content.caption}</Rise>
        </p>
      </div>

      <div className="relative order-4 mt-10 self-start pr-5 lg:absolute lg:top-[calc(var(--header-h)+var(--g)*15.6)] lg:right-[calc(var(--u)*2.6)] lg:mt-0 lg:pr-[calc(var(--g)*1.7)]">
        <span aria-hidden="true" className={`${LINE} right-0`} />
        <p className="font-body text-lg tracking-[0.12em] uppercase lg:w-min lg:text-[calc(var(--g)*2.6)] lg:leading-[1.55]">
          {content.tagline}
        </p>
      </div>

      {/* A soft warm light behind the carousel, so the row sits in a lit space instead of an empty one. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute hidden lg:block lg:top-[calc(var(--uy)*60)] lg:left-0 lg:h-[calc(var(--uy)*50)] lg:w-full lg:bg-[radial-gradient(ellipse_45%_60%_at_50%_50%,rgba(255,150,80,0.6),transparent_70%),radial-gradient(ellipse_75%_70%_at_50%_55%,rgba(250,212,188,0.9),transparent_75%),radial-gradient(ellipse_30%_45%_at_18%_70%,rgba(244,168,190,0.55),transparent_70%),radial-gradient(ellipse_30%_45%_at_82%_35%,rgba(160,200,235,0.45),transparent_70%)]"
      />
      <CurvedCarouselFrame
        urls={content.strip.map((item) => mediaUrl(item.image))}
        label="Selected spaces by Artrium Studio"
        className="hidden aspect-[15/5] w-full lg:absolute lg:top-[calc(var(--uy)*68)] lg:left-0 lg:block"
      />
      {/* Phones and upright tablets: big 2:3 photos that keep drifting sideways (hwc-strip in globals.css).
          The list is drawn twice so the loop never shows a gap; screen readers skip the second copy. */}
      <div className="hwc-strip order-5 -mx-6 mt-10 overflow-hidden lg:hidden">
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
