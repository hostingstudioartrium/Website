"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnScrollDown } from "@/components/animations/playOnScrollDown";
import { isStacked } from "@/lib/layout";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  title: string;
  tagline: string;
  imageSrc: string;
};

// Our Approach with a still image: the section starts black, the title fades out and the image fades in as you
// scroll. One scroll step plays the whole reveal, then the next scroll moves on to the next section.
export function ApproachImage({ title, tagline, imageSrc }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      const image = imageRef.current;
      const titleEl = titleRef.current;
      if (!section || !image || !titleEl) return;

      // Reduced motion: no animation. Show the image straight away.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(image, { opacity: 1 });
        return;
      }

      // Phones and portrait tablets: no pinning. The image fades in once, when the section reaches the screen,
      // and the page then scrolls on as normal.
      if (isStacked()) {
        gsap.fromTo(
          image,
          { opacity: 0 },
          { opacity: 1, duration: 1.2, ease: "power1.out", scrollTrigger: { trigger: section, start: "top 85%", once: true } },
        );
        return;
      }

      playOnScrollDown(
        section,
        (callbacks) => {
          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              // Pin just below the fixed header, so the title is never hidden behind it.
              start: () => `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
              end: "+=50%",
              pin: true,
              scrub: 0.5,
              invalidateOnRefresh: true,
              ...callbacks,
            },
          });

          timeline
            .fromTo(titleEl, { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "none" }, 0)
            .fromTo(image, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "none" }, 0.2);

          return () => timeline.progress(1);
        },
        contextSafe,
      );
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative flex h-lvh items-start justify-center overflow-hidden bg-black">
      {/* The image starts hidden (opacity 0) and is faded in by the scroll timeline above. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        src={imageSrc}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ opacity: 0 }}
      />
      <div ref={titleRef} className="relative z-10 px-6 pt-24 text-center text-white lg:pt-[calc(var(--u)*6.6)]">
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
