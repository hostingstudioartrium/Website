"use client";

import { Fragment, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { SectionData } from "@artrium/shared";
import { playOnEnter } from "@/components/animations/playOnEnter";
import { MediaFrame } from "@/components/media/MediaFrame";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"wcw.story"> };

// Each word sits in a mask, so it rises out of its own line rather than fading in place.
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, index) => (
        <Fragment key={index}>
          <span className="inline-block overflow-hidden align-top">
            <span data-word className="inline-block will-change-transform">
              {word}
            </span>
          </span>
          {index < text.split(" ").length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

// Entrance, when the section comes into view: the heading's words rise one by one, then the subheading,
// the paragraph's words, and finally the three images. It plays each time the reader scrolls down to it, never in
// reverse on the way up (see playOnEnter).
// Hover: each image lifts with a soft shadow and a slight zoom, and its caption underlines.
export function StoryCards({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const root = sectionRef.current;
      if (!root) return;

      const headingWords = gsap.utils.toArray<HTMLElement>("[data-heading] [data-word]", root);
      const subheading = root.querySelector<HTMLElement>("[data-subheading]");
      const bodyWords = gsap.utils.toArray<HTMLElement>("[data-body] [data-word]", root);
      const rises = gsap.utils.toArray<HTMLElement>("[data-story-rise]", root);
      const zooms = gsap.utils.toArray<HTMLElement>("[data-story-zoom]", root);
      const captions = gsap.utils.toArray<HTMLElement>("[data-story-caption]", root);

      gsap.set([...headingWords, ...bodyWords], { yPercent: 115, rotate: 4, opacity: 0 });
      if (subheading) gsap.set(subheading, { autoAlpha: 0, y: 12 });
      // Each image waits below its place, hidden behind a mask that opens from the bottom edge.
      gsap.set(rises, { y: 160, clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(zooms, { scale: 1.25 });
      gsap.set(captions, { y: 30, autoAlpha: 0 });

      const timeline = gsap.timeline({ paused: true });
      playOnEnter(root, timeline);

      timeline
        .to(headingWords, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.9, ease: "power4.out", stagger: 0.07 }, 0)
        .to(subheading, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power2.out" }, 0.5)
        .to(bodyWords, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.015 }, 0.6)
        // The images rise from the bottom one after another, unmasking as they come up and settling from a zoom.
        .to(rises, { y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power4.out", stagger: 0.15 }, 0.4)
        .to(zooms, { scale: 1, duration: 1.6, ease: "power3.out", stagger: 0.15 }, 0.4)
        .to(captions, { y: 0, autoAlpha: 1, duration: 0.8, ease: "power3.out", stagger: 0.15 }, 0.9);
    },
    { scope: sectionRef },
  );

  return (
    // Figma (1440 frame, sizes in vw = px / 14.4): heading 46px below the hero, three images 454px tall edge to edge
    // within a 64px margin.
    <section ref={sectionRef} className="bg-white px-6 pt-16 pb-16 lg:px-[calc(var(--u)*4.44)] lg:pt-[calc(var(--u)*3.2)] lg:pb-[calc(var(--u)*4.17)]">
      <div className="text-center">
        <h2 data-heading className="font-didone text-4xl leading-none tracking-[0.052em] text-black uppercase lg:text-[calc(var(--u)*2.78)]">
          <Words text={content.heading} />
        </h2>
        <p data-subheading className="font-body mt-4 text-base leading-none tracking-[0.046em] text-black uppercase lg:mt-[calc(var(--u)*1.6)] lg:text-[calc(var(--u)*1.39)]">
          {content.subheading}
        </p>
        <p data-body className="font-body mx-auto mt-6 max-w-5xl text-xs leading-[1.57] tracking-[0.15em] text-black uppercase lg:mt-[calc(var(--u)*1.39)] lg:max-w-[calc(var(--u)*82)] lg:text-[calc(var(--u)*0.97)]">
          <Words text={content.body} />
        </p>
      </div>

      <div className="mt-10 grid w-full gap-6 md:grid-cols-3 lg:mt-[calc(var(--u)*2.7)] lg:gap-[calc(var(--u)*0.97)]">
          {content.cards.map((card, index) => (
          <figure key={index} data-story-card className="group transition-transform duration-500 ease-out hover:-translate-y-1">
            <div data-story-rise className="overflow-hidden transition-shadow duration-500 will-change-transform group-hover:shadow-2xl">
              <div data-story-zoom className="will-change-transform">
                <div className="transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                  <MediaFrame
                    image={card.image}
                    label={card.title}
                    className="aspect-[4/3] w-full lg:aspect-auto lg:h-[calc(var(--u)*31.5)]"
                    tone={index === 0 ? "dark" : index === 1 ? "light" : "warm"}
                  />
                </div>
              </div>
            </div>
            <figcaption data-story-caption className="font-body mt-4 text-base leading-[1.4] tracking-[0.05em] text-black uppercase lg:mt-[calc(var(--u)*1.94)] lg:text-[calc(var(--u)*1.39)]">
              <p className="font-semibold transition-colors group-hover:text-terracotta">{card.title}</p>
              <p>{card.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
