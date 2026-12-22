import type { SectionData } from "@artrium/shared";
import { ClientLogos } from "@/components/sections/ClientLogos";
import { HeroIntro } from "@/components/sections/HeroIntro";
import { MediaFrame } from "@/components/media/MediaFrame";

type Props = { content: SectionData<"home.hero"> };

// The hero fills the screen below the header on every screen (min-h, so very short screens can still fit the text).
// The headline is centred in it. The client logos run in a strip below it, outside the first screen.
// It opens with the text on black; while the reader scrolls, the words disappear and then the image shows (HeroIntro).
export function Hero({ content }: Props) {
  const hasMedia = Boolean(content.backgroundImage || content.backgroundVideo);

  return (
    <section className="pt-(--header-h)">
      <HeroIntro
        background={
          hasMedia ? (
            <MediaFrame image={content.backgroundImage} video={content.backgroundVideo} label="Hero background" className="h-full w-full" tone="dark" preferImageOnPhones full />
          ) : null
        }
        headline={content.headline}
        subline={content.subline}
      />

      {/* Client logos: a white strip under the image, so it is seen only after scrolling. White, because most logos are
          drawn for white paper; the black and dark blue ones could not be seen on the dark image. */}
      {/* The space above the logos is one logo height (2.5rem; desktop 3.3u). The same space below them is the top
          padding of the next section (FeaturedTrio). */}
      <div className="bg-white pt-10 lg:pt-[calc(var(--u)*3.3)]">
        <div className="logo-marquee w-full">
          <ClientLogos clients={content.clients} />
        </div>
      </div>
    </section>
  );
}
