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
  // lg:[--u:1vw]: an ordinary scrolling section, so its desktop sizes follow the screen width and fill it.
  return (
    <section className="relative overflow-hidden bg-white px-6 py-12 lg:px-0 lg:[--u:1vw] lg:pt-[calc(var(--u)*3.05)] lg:pb-[calc(var(--u)*3)]">
      <ArchMotif
        line="#f4e4df"
        background="#ffffff"
        base
        className="pointer-events-none absolute top-[calc(var(--u)*15.6)] left-[calc(var(--u)*33.4)] hidden w-[calc(var(--u)*32.6)] lg:block"
      />

      <div className="relative space-y-16 lg:space-y-[calc(var(--u)*3.27)]">
        {content.rows.map((row, index) => {
          const imageLeft = index % 2 === 0;
          return (
            <div key={index} className="grid gap-8 lg:relative lg:block lg:h-[calc(var(--u)*31.8)]">
              <HoverMedia
                image={row.image}
                video={row.video}
                label={row.title}
                className={
                  imageLeft
                    ? "aspect-[4/3] shadow-[0_0.3vw_1vw_rgba(29,27,26,0.25)] lg:absolute lg:top-0 lg:left-[calc(var(--u)*7.85)] lg:aspect-auto lg:h-[calc(var(--u)*31.8)] lg:w-[calc(var(--u)*35.7)] lg:rounded-[calc(var(--u)*0.6)]"
                    : "aspect-[4/3] shadow-[0_0.3vw_1vw_rgba(29,27,26,0.25)] lg:absolute lg:top-0 lg:left-[calc(var(--u)*54.9)] lg:aspect-auto lg:h-[calc(var(--u)*31.5)] lg:w-[calc(var(--u)*32.9)] lg:rounded-[calc(var(--u)*0.6)]"
                }
                tone={imageLeft ? "warm" : "dark"}
              />
              <div
                className={
                  imageLeft
                    ? "lg:absolute lg:top-[calc(var(--u)*2.8)] lg:left-[calc(var(--u)*48.5)] lg:w-[calc(var(--u)*44.5)]"
                    : "lg:absolute lg:top-[calc(var(--u)*4.4)] lg:left-[calc(var(--u)*6.94)] lg:w-[calc(var(--u)*44.5)]"
                }
              >
                                <h2 className="font-didone text-3xl leading-none tracking-[0.062em] text-black uppercase lg:text-[calc(var(--u)*2.5)]">
                  <Rise>{row.title}</Rise>
                </h2>
                <p className="font-body mt-6 text-xs leading-[1.57] tracking-[0.076em] whitespace-pre-line text-black uppercase lg:mt-[calc(var(--u)*4.2)] lg:text-[calc(var(--u)*0.97)]">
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
