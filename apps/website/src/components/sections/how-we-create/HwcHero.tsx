import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import FlatGallery from "@/components/media/FlatGallery";
import { galleryPhotos } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { CurvedCarouselFrame } from "@/components/three/CurvedCarouselFrame";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"hwc.hero"> };

// Figma (1440 frame, sizes in vw = px / 14.4): model 896×1344 at x 272, y 87; circle 617 at x 67, y 1020;
// themes at x 64, y 259; heading at y 620; right text at x 1289, y 591 with its line at x 1258; strip from y 1630.
// On desktop, widths and text use the screen width (--u: 1vw), so the hero always fills the width. Heights and top
// positions use --uy, which also shrinks on wide, short screens (16:9 and wider), so the model and the heading are
// on the first screen there too. On a 16:10 or squarer screen --uy and --u are the same.
export function HwcHero({ content }: Props) {
  return (
    <section className="relative flex flex-col px-6 pt-[calc(var(--header-h)+0.5rem)] pb-16 lg:block lg:h-[calc(var(--uy)*108)] lg:p-0 lg:[--u:1vw] lg:[--uy:min(1vw,1.6svh)]">
      <span
        aria-hidden="true"
        className="absolute hidden rounded-full bg-gradient-to-r from-terracotta via-terracotta/40 to-transparent lg:top-[calc(var(--uy)*51.8)] lg:left-[calc(var(--u)*13.9-var(--uy)*16)] lg:block lg:size-[calc(var(--uy)*32)]"
      />

      {/* The gallery: centred on the screen, 52 units wide like the design. On a flat screen it gets narrower, so the
          photo, the name (84px with its gaps) and the thumbnails still fit on the first screen. */}
      <div className="order-2 mx-auto mt-10 w-full min-w-0 lg:absolute lg:top-[calc(var(--uy)*6.04)] lg:left-1/2 lg:mx-0 lg:mt-0 lg:w-[min(calc(var(--u)*52),calc((100svh-var(--uy)*6.04-84px)*1.297))] lg:-translate-x-1/2">
        <FlatGallery photos={galleryPhotos(content.gallery)} className="w-full" />
      </div>

      <ul className="font-body order-3 mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm tracking-[0.12em] text-ink/70 uppercase lg:absolute lg:top-[calc(var(--uy)*6.04)] lg:left-[calc(var(--u)*4.65)] lg:block lg:text-[calc(var(--u)*1.6)] lg:text-ink">
        {content.themes.map((theme, index) => (
          <li key={index}>
            <Rise delay={index * 0.08}>{theme.label}</Rise>
          </li>
        ))}
      </ul>

      <div className="order-1 mt-10 lg:absolute lg:top-[calc(var(--uy)*38)] lg:left-[calc(var(--u)*4.65)] lg:mt-0">
        <h1 className="font-body text-4xl leading-[1.4] tracking-[0.08em] uppercase lg:w-[calc(var(--u)*21)] lg:text-[calc(var(--u)*3.9)]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={0.3 + index * 0.1}>
              {line}
            </Rise>
          ))}
        </h1>
        <p className="font-body mt-1 text-sm tracking-[0.12em] uppercase lg:mt-[calc(var(--u)*0.6)] lg:w-[calc(var(--u)*20)] lg:text-[calc(var(--u)*1.2)] lg:leading-[2]">
          <Rise delay={0.6}>{content.caption}</Rise>
        </p>
      </div>

      <div className="order-4 mt-10 flex pl-6 lg:absolute lg:top-[calc(var(--uy)*38.9)] lg:left-[calc(var(--u)*87.36)] lg:mt-0 lg:flex lg:h-[calc(var(--uy)*18.2)] lg:items-center lg:pl-[calc(var(--u)*2.08)]">
        <p className="font-body w-min text-lg tracking-[0.12em] uppercase lg:text-[calc(var(--u)*2.6)] lg:leading-[2]">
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
