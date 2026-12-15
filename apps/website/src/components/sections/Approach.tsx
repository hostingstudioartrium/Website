import type { SectionData } from "@artrium/shared";
import { ApproachScroll } from "@/components/sections/ApproachScroll";
import { ApproachImage } from "@/components/sections/ApproachImage";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mediaUrl } from "@/lib/media";

type Props = { content: SectionData<"home.approach"> };

export function Approach({ content }: Props) {
  const videoSrc = mediaUrl(content.backgroundVideo);

  // With a video, the section is scroll-driven. Without one, it is a still background with the title on top.
  if (videoSrc) {
    return (
      <ApproachScroll
        title={content.title}
        tagline={content.tagline}
        videoSrc={videoSrc}
        posterSrc={mediaUrl(content.backgroundImage)}
      />
    );
  }

  // With only an image, the section is scroll-driven too: it fades in from black as you scroll.
  const imageSrc = mediaUrl(content.backgroundImage);
  if (imageSrc) {
    return <ApproachImage title={content.title} tagline={content.tagline} imageSrc={imageSrc} />;
  }

  return (
    <section className="relative flex min-h-[80vh] items-start justify-center overflow-hidden bg-ink px-6 text-center text-white lg:h-[calc(var(--u)*64.8)] lg:min-h-0">
      <div className="absolute inset-0">
        <MediaFrame image={content.backgroundImage} label="Our approach background" className="h-full w-full" tone="warm" />
      </div>
      {/* Figma: the title sits near the top (95px down), not centred. */}
      <div className="relative z-10 pt-24 lg:pt-[calc(var(--u)*6.6)]">
        <h2 className="font-playfair text-6xl leading-[0.8] tracking-[0.03em] uppercase whitespace-pre-line lg:text-[calc(var(--u)*7)] lg:leading-[0.73]">
          {content.title.replace(" ", "\n")}
        </h2>
        <p className="font-didone mt-6 text-sm tracking-[0.4em] uppercase lg:mt-[calc(var(--u)*3.1)] lg:text-[calc(var(--u)*1.45)] lg:tracking-[0.47em]">{content.tagline}</p>
      </div>
    </section>
  );
}

