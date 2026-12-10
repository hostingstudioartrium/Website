"use client";

import { useRef } from "react";
import type { SectionData } from "@artrium/shared";
import { ArchMotif } from "@/components/media/ArchMotif";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mediaUrl } from "@/lib/media";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"wcw.ideas"> };

// Shows the row's video, paused, and plays it while the pointer is over it. Without a video, shows the image.
function HoverMedia({ image, video, label, className, tone }: {
  image: string | null;
  video: string | null;
  label: string;
  className: string;
  tone: "warm" | "dark";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const src = mediaUrl(video);

    const popOut = "rounded-2xl transition-[transform,box-shadow] duration-[800ms] ease-in-out will-change-transform hover:z-10 lg:hover:scale-[1.22] hover:shadow-[0_35px_60px_-15px_rgba(29,27,26,0.45)]";

  if (!src) return <MediaFrame image={image} label={label} className={`${className} ${popOut}`} tone={tone} />;

  return (
    <div
      className={`relative overflow-hidden ${className} ${popOut}`}
      onMouseEnter={() => void ref.current?.play().catch(() => undefined)}
      onMouseLeave={() => ref.current?.pause()}
    >
      <video
        ref={ref}
        src={src}
        poster={mediaUrl(image) ?? undefined}
        aria-label={label}
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

// Rows alternate: image left / text right, then text left / image right, over a faint arch.
// Figma (1440 frame, sizes in vw = px / 14.4): image 1 is 514×458, 113px from the left, with its text 698px from the
// left; image 2 is 474×453, 791px from the left, with its text 100px from the left. Rows are 505px apart.
export function IdeasBecomePlaces({ content }: Props) {
  return (
    <section className="relative overflow-hidden bg-white px-6 py-12 lg:px-0 lg:pt-[3.05vw] lg:pb-[3vw]">
      <ArchMotif
        line="#f4e4df"
        background="#ffffff"
        base
        className="pointer-events-none absolute top-[15.6vw] left-[33.4vw] hidden w-[32.6vw] lg:block"
      />

      <div className="relative space-y-16 lg:space-y-[3.27vw]">
        {content.rows.map((row, index) => {
          const imageLeft = index % 2 === 0;
          return (
            <div key={index} className="grid gap-8 lg:relative lg:block lg:h-[31.8vw]">
              <HoverMedia
                image={row.image}
                video={row.video}
                label={row.title}
                className={
                  imageLeft
                    ? "aspect-[4/3] shadow-[0_0.3vw_1vw_rgba(29,27,26,0.25)] lg:absolute lg:top-0 lg:left-[7.85vw] lg:aspect-auto lg:h-[31.8vw] lg:w-[35.7vw] lg:rounded-[0.6vw]"
                    : "aspect-[4/3] shadow-[0_0.3vw_1vw_rgba(29,27,26,0.25)] lg:absolute lg:top-0 lg:left-[54.9vw] lg:aspect-auto lg:h-[31.5vw] lg:w-[32.9vw] lg:rounded-[0.6vw]"
                }
                tone={imageLeft ? "warm" : "dark"}
              />
              <div
                className={
                  imageLeft
                    ? "lg:absolute lg:top-[2.8vw] lg:left-[48.5vw] lg:w-[44.5vw]"
                    : "lg:absolute lg:top-[4.4vw] lg:left-[6.94vw] lg:w-[44.5vw]"
                }
              >
                                <h2 className="font-didone text-3xl leading-none tracking-[0.062em] text-black uppercase lg:text-[2.5vw]">
                  <Rise>{row.title}</Rise>
                </h2>
                <p className="font-body mt-6 text-xs leading-[1.57] tracking-[0.076em] whitespace-pre-line text-black uppercase lg:mt-[4.2vw] lg:text-[0.97vw]">
                  <Rise delay={0.2}>{row.body}</Rise>
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
