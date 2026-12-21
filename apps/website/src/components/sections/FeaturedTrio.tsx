"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { SectionData } from "@artrium/shared";

import { playOnEnter } from "@/components/animations/playOnEnter";
import { MediaFrame } from "@/components/media/MediaFrame";
import { isStacked } from "@/lib/layout";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"home.trio"> };

const POP = 0.285; // Figma: centre card 582×474, side cards 453×369, so the centre one is 1.285× larger
const FADE_REACH = 0.3; // fraction of the screen width over which the pop fades out from the centre

// A continuous carousel of images, all the same size. The row never stops.
// The image nearest the centre of the screen pops out larger than the others, and the effect fades out
// toward the edges.
export function FeaturedTrio({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  // Older saved content may not have the images list yet, so show placeholders until images are uploaded.
  const uploaded = Array.isArray(content.images) ? content.images : [];
  const items = uploaded.length > 0 ? uploaded : [{ image: null }, { image: null }, { image: null }];

    useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = sectionRef.current;
    if (!section) return;

    // Low-memory phones and tablets (Chrome reports 4 GB or less): skip the centre pop. It measures and sets every image
    // each frame. Desktops always keep it: some browsers (Brave) report a low figure on purpose, to stop tracking.
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (isStacked() && memory !== undefined && memory <= 4) return;

    const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-trio-card]"));

    // Runs every frame while the row moves, so the centred image is always the one that pops.
    const update = () => {
      const centre = window.innerWidth / 2;
      const reach = window.innerWidth * FADE_REACH;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - centre);
        const amount = Math.max(0, 1 - distance / reach);
        gsap.set(card, { scale: 1 + POP * amount, zIndex: amount > 0.5 ? 2 : 1 });
      }
    };

    // Only run the frame loop while the section is on screen.
    let running = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        gsap.ticker.add(update);
      } else if (!entry.isIntersecting && running) {
        running = false;
        gsap.ticker.remove(update);
      }
    });
    observer.observe(section);

    return () => {
      observer.disconnect();
      if (running) gsap.ticker.remove(update);
    };
  }, []);

    // Entrance, when the section comes into view: each image rises from below, unmasking from its bottom edge and
  // settling from a slight zoom, one after another. It plays once on the way down, and
  // again after a return to the top of the page (see playOnEnter). It moves an inner wrapper, because the centre pop
  // above sets the card's scale every frame.
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const root = sectionRef.current;
      if (!root) return;

      const rises = gsap.utils.toArray<HTMLElement>("[data-trio-rise]", root);

      gsap.set(rises, { y: 160, scale: 1.15, clipPath: "inset(100% 0% 0% 0% round 1.1vw)" });

      const timeline = gsap.timeline({ paused: true });
      timeline.to(rises, {
        y: 0,
        scale: 1,
        clipPath: "inset(0% 0% 0% 0% round 1.1vw)",
        duration: 1.2,
        ease: "power4.out",
        stagger: 0.12,
        // Drop the mask once landed, so it does not cut off the card's shadow.
        clearProps: "clipPath",
      });

      // Play once on the way down, then keep the photos. They hide again only when the reader is back at the very top
      // of the page and the row is below the screen, so they never vanish while they can be seen.
      playOnEnter(root, timeline);
    },
    { scope: sectionRef },
  );

  // Top padding = the part of the centre photo that pops out above the row (9.75vw; desktop 3.65u) + one logo height
  // (2.5rem; desktop 3.3u), so the client logos above stand exactly in the middle between the hero and this photo.
  return (
        <section ref={sectionRef} className="trio-marquee relative z-10 overflow-hidden pt-[calc(2.5rem+9.75vw)] pb-4 lg:pt-[calc(var(--u)*6.95)] lg:pb-[calc(var(--u)*8.85)]">
      <div className="trio-marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-[8.8vw] pr-[8.8vw] lg:gap-[calc(var(--u)*8.8)] lg:pr-[calc(var(--u)*8.8)]">
            {items.map((item, index) => (
                                <div key={index} data-trio-card className="relative aspect-[582/474] w-[84vw] shrink-0 will-change-transform lg:w-[calc(var(--u)*31.5)]">
                <div data-trio-rise className="h-full w-full will-change-transform">
                  <MediaFrame
                    image={item.image}
                    label={`Featured image ${index + 1}`}
                    className="h-full w-full rounded-2xl shadow-xl lg:rounded-[calc(var(--u)*1.1)]"
                    tone={index % 3 === 0 ? "warm" : index % 3 === 1 ? "dark" : "light"}
                  />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

