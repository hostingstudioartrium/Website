import type { SectionData } from "@artrium/shared";
import { ClientLogos } from "@/components/sections/ClientLogos";
import { HeroIntro } from "@/components/sections/HeroIntro";
import { MediaFrame } from "@/components/media/MediaFrame";

type Props = { content: SectionData<"home.hero"> };

// The hero fills the screen below the header on every screen (min-h, so very short screens can still fit the text).
// The headline is centred in it. The client logos run in a strip below it, outside the first screen.
// It opens with the text on black; the image then appears and the text fades away (HeroIntro).
export function Hero({ content }: Props) {
  return (
    <section className="pt-(--header-h)">
      <div className="relative flex min-h-[calc(100svh-var(--header-h))] flex-col items-center justify-center overflow-hidden bg-ink px-6 text-center text-white">
        <HeroIntro
          background={<MediaFrame image={content.backgroundImage} video={content.backgroundVideo} label="Hero background" className="h-full w-full" tone="dark" preferImageOnPhones />}
          text={
            <div className="py-12 lg:py-[calc(var(--u)*3)]">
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
      </div>

      {/* Client logos: a white strip under the image, so it is seen only after scrolling. White, because most logos are
          drawn for white paper; the black and dark blue ones could not be seen on the dark image. */}
      <div className="flex h-[110px] items-center bg-white lg:h-[calc(var(--u)*8)]">
        <div className="logo-marquee w-full">
          <ClientLogos clients={content.clients} />
        </div>
      </div>
    </section>
  );
}
