import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mediaUrl } from "@/lib/media";

type Props = { content: SectionData<"home.hero"> };

// Figma (1440 frame, sizes in vw = px / 14.4): the hero is 585px tall below the header. The headline starts 154px
// from the top, and the client logos run along the bottom 82px over the image.
export function Hero({ content }: Props) {
  return (
    <section className="pt-(--header-h)">
      <div className="relative flex min-h-[70vh] flex-col items-center overflow-hidden bg-ink px-6 text-center text-white lg:h-[calc(var(--u)*40.6)] lg:min-h-0">
        <div className="absolute inset-0 opacity-40">
          <MediaFrame image={content.backgroundImage} video={content.backgroundVideo} label="Hero background" className="h-full w-full" tone="dark" />
        </div>

        <div className="relative z-10 pt-28 pb-32 lg:pt-[calc(var(--u)*10.4)] lg:pb-0">
          {/* max-w makes "Where imagination / finds its form" break where the design does, even without a typed line break. */}
          <h1 className="font-didone mx-auto text-5xl leading-[0.9] tracking-[0.02em] uppercase whitespace-pre-line sm:text-7xl lg:max-w-[calc(var(--u)*75)] lg:text-[calc(var(--u)*6.95)]">
            {content.headline}
          </h1>
          <p className="font-didone mt-10 text-sm tracking-[0.3em] text-white/85 uppercase lg:mt-[calc(var(--u)*5.3)] lg:text-[calc(var(--u)*1.11)] lg:tracking-[0.52em]">
            {content.subline}
          </p>
        </div>

        {/* Client logos: on top of the image, along its bottom 82px. */}
        <div className="logo-marquee absolute inset-x-0 bottom-0 z-10 flex h-[82px] items-center lg:h-[calc(var(--u)*5.7)]">
          <div className="logo-marquee-track">
            {/* The list is rendered twice so the track can loop seamlessly. The second copy is hidden from screen readers. */}
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-14 pr-14 lg:gap-[calc(var(--u)*3.9)] lg:pr-[calc(var(--u)*3.9)]">
                {content.clients.map((client, index) => {
                  // Older saved content has no logo field, so treat a missing logo like an empty one.
                  const logo = mediaUrl(client.logo);
                  return logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={index} src={logo} alt={copy === 0 ? client.name : ""} className="h-10 w-auto shrink-0 object-contain lg:h-[calc(var(--u)*3.3)]" />
                  ) : (
                    <span key={index} className="font-body shrink-0 text-sm tracking-[0.25em] whitespace-nowrap text-white/60 uppercase lg:text-[calc(var(--u)*1)]">
                      {client.name}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
