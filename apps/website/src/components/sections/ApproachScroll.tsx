"use client";

import { useRef } from "react";
import { Photo } from "@/components/media/Photo";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { isStacked } from "@/lib/layout";

type Props = {
  title: string;
  tagline: string;
  videoSrc: string;
  posterSrc: string | null;
};

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Scroll-driven section, built with GSAP ScrollTrigger.
// The section pins while you scroll through it. The title fades out, the video fades in, and the video's
// playhead is scrubbed by the scroll position (scrub smooths it). When the timeline ends, the pin releases
// and the page continues to the next section.
export function ApproachScroll({ title, tagline, videoSrc, posterSrc }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const video = videoRef.current;
      const section = sectionRef.current;
      if (!video || !section) return;

      // The stacked layout (phones and portrait tablets) shows the still background: the video stays hidden by CSS and,
      // with preload="none", is never downloaded there.
      if (isStacked()) return;

      // Set here, not in the page, so phones do not download this picture a second time in the big size.
      if (posterSrc) video.poster = posterSrc;

      // Reduced motion: no pinning or scrubbing. The poster frame and the title stay in place.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // The playhead is a plain object so the timeline can tween it; onUpdate applies it to the video.
      // A fresh one is made each time the section is rebuilt.
      let playhead = { t: 0 };
      // Seeking is the expensive part, so skip changes too small to see (about one frame at 30 fps).
      let lastSeekTime = -1;
      const seek = () => {
        if (!Number.isFinite(video.duration) || video.duration <= 0) return;
        const target = playhead.t * video.duration;
        if (Math.abs(target - lastSeekTime) < 1 / 30) return;
        lastSeekTime = target;
        video.currentTime = target;
      };

      // Once metadata loads, the duration is known, so re-measure the scroll distance and seek to the start.
      video.addEventListener("loadedmetadata", () => {
        seek();
        ScrollTrigger.refresh();
      });
      // Desktop only: start loading the video now (it is preload="none" in the page, so phones skip it).
      video.preload = "metadata";
      video.load();

      // Animates on the way down only (see playOnScrollDown): scrolling back up passes the section on its last frame.
      playOnScrollDown(
        section,
        (callbacks) => {
          // Start state: title showing, video hidden at its first frame.
          playhead = { t: 0 };
          lastSeekTime = -1;
          seek();

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              // Pin just below the fixed header, so the title is never hidden behind it. The section is a full
              // screen tall, so the video always reaches the bottom edge (the extra header-height is cut off below).
              start: () =>
                `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
              end: "+=120%",
              pin: true,
              // No smoothing: the video is on its last frame exactly when the pin releases.
              scrub: true,
              invalidateOnRefresh: true,
              ...callbacks,
            },
          });

          timeline
            .fromTo(
              titleRef.current,
              { opacity: 1 },
              { opacity: 0, duration: 0.2, ease: "none" },
              0,
            )
            .fromTo(
              video,
              { opacity: 0 },
              { opacity: 1, duration: 0.15, ease: "none" },
              0.15,
            )
            .to(
              playhead,
              { t: 1, duration: 0.8, ease: "none", onUpdate: seek },
              0.2,
            );

          return () => timeline.progress(1);
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="relative flex h-lvh items-start justify-center overflow-hidden bg-black"
    >
      {/* Always in the page, so the pinned scroll is built once, in page order, when the page loads. Phones and
          portrait tablets see the still image instead (lg:hidden / hidden lg:block). */}
      {posterSrc && (
        <Photo
          src={posterSrc}
          full
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover lg:hidden"
        />
      )}
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        playsInline
        preload="none"
        aria-hidden="true"
        className="absolute inset-0 hidden h-full w-full object-cover lg:block"
        style={{ opacity: 0 }}
      />
      {/* Figma: the title sits near the top (95px down), not centred. */}
      <div
        ref={titleRef}
        className="relative z-10 px-6 pt-24 text-center text-white lg:pt-[calc(var(--u)*6.6)]"
      >
        <h2 className="font-playfair text-6xl leading-[0.8] tracking-[0.03em] uppercase whitespace-pre-line lg:text-[calc(var(--u)*7)] lg:leading-[0.73]">
          {title.replace(" ", "\n")}
        </h2>
        <p className="font-didone mt-6 text-sm tracking-[0.4em] uppercase lg:mt-[calc(var(--u)*3.1)] lg:text-[calc(var(--u)*1.45)] lg:tracking-[0.47em]">
          {tagline}
        </p>
      </div>
    </section>
  );
}
