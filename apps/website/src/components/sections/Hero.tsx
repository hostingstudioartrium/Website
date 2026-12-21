import type { SectionData } from "@artrium/shared";
import { ClientLogos } from "@/components/sections/ClientLogos";
import { HeroIntro } from "@/components/sections/HeroIntro";
import { MediaFrame } from "@/components/media/MediaFrame";

type Props = { content: SectionData<"home.hero"> };

// The hero fills the screen below the header on every screen (min-h, so very short screens can still fit the text).
// The headline is centred in the space above the client logos, which run along the bottom over the image.
// It opens with the text on black; the image then appears and the text fades away (HeroIntro).
export function Hero({ content }: Props) {
  return (
    <section className="pt-(--header-h)">
      <div className="relative flex min-h-[calc(100svh-var(--header-h))] flex-col items-center justify-center overflow-hidden bg-ink px-6 text-center text-white">
        <HeroIntro
          background={<MediaFrame image={content.backgroundImage} video={content.backgroundVideo} label="Hero background" className="h-full w-full" tone="dark" preferImageOnPhones />}
          text={
            // Bottom padding = the logo strip's height, so the headline is centred in the space above it.
            <div className="pt-12 pb-[calc(82px+3rem)] lg:pt-[calc(var(--u)*3)] lg:pb-[calc(var(--u)*8.7)]">
              {/* max-w makes "Where imagination / finds its form" break where the design does, even without a typed line break. */}
              <h1 className="font-didone mx-auto text-5xl leading-[0.9] tracking-[0.02em] uppercase whitespace-pre-line sm:text-7xl lg:max-w-[calc(var(--u)*75)] lg:text-[calc(var(--u)*6.95)]">
                {content.headline}
              </h1>
              <p className="font-didone mt-10 text-sm tracking-[0.3em] text-white/85 uppercase lg:mt-[calc(var(--u)*5.3)] lg:text-[calc(var(--u)*1.11)] lg:tracking-[0.52em]">
                {content.subline}
              </p>
            </div>
          }
        />

        {/* A soft shade behind the logos, so white logos stay readable on the bright image. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] bg-gradient-to-t from-black/60 to-transparent lg:h-[calc(var(--u)*10)]" />

        {/* Client logos: on top of the image, along its bottom 82px. */}
        <div className="logo-marquee absolute inset-x-0 bottom-0 z-10 flex h-[82px] items-center lg:h-[calc(var(--u)*5.7)]">
          <ClientLogos clients={content.clients} />
        </div>
      </div>
    </section>
  );
}
