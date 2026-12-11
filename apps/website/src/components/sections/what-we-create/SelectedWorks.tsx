"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import { Rise } from "@/components/animations/Rise";

gsap.registerPlugin(useGSAP);

type Props = { content: SectionData<"wcw.selectedWorks"> };

const SECONDS_PER_ITEM = 3;

// Three columns: the heading on the left, a tall window in the middle where framed images roll upwards without
// stopping, and a large framed image on the right.
// Figma (1440 frame, sizes in vw = px / 14.4): window 253px wide and 820px tall, 610px from the left; images
// 253×335, 68px apart; large image 477×633, 900px from the left and 98px below the top of the window.
export function SelectedWorks({ content }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);

  const list =
    content.images.length > 0
      ? content.images
      : [{ image: null }, { image: null }, { image: null }, { image: null }];
  // The list is shown twice so the loop joins up seamlessly.
  const loop = [...list, ...list];

  useGSAP(
    (_context, contextSafe) => {
      const track = trackRef.current;
      if (
        !track ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;

      let tween: gsap.core.Tween | null = null;
      // One full loop is the distance from the first image to the first image of the second copy. The sizes are in
      // vw, so the distance is measured again when the window is resized.
      const start = () => {
        const progress = tween?.progress() ?? 0;
        tween?.kill();
        const second = track.children[list.length] as HTMLElement | undefined;
        if (!second) return;
        const distance = second.offsetTop;
        tween = gsap.fromTo(
          track,
          { y: 0 },
          {
            y: -distance,
            duration: list.length * SECONDS_PER_ITEM,
            ease: "none",
            repeat: -1,
          },
        );
        tween.progress(progress);
      };
      start();

      const onResize = contextSafe ? contextSafe(start) : start;
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    },
    { scope: trackRef, dependencies: [list.length] },
  );

  // lg:[--u:1vw]: an ordinary scrolling section, so its desktop sizes follow the screen width and fill it.
  return (
    <section className="relative grid gap-12 bg-white px-6 py-16 lg:block lg:[--u:1vw] lg:h-[calc(var(--u)*56.94)] lg:p-0 lg:mb-[calc(var(--u)*1.8)]">
      <div className="lg:absolute lg:top-[calc(var(--u)*11.25)] lg:left-[calc(var(--u)*4.44)]">
        <h2 className="font-didone text-4xl leading-[1.23] tracking-[0.047em] text-[#161615] uppercase lg:text-[calc(var(--u)*3.33)]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={index * 0.1}>
              {line}
            </Rise>
          ))}
        </h2>
        <p className="font-body mt-6 max-w-[16rem] text-sm leading-[1.22] tracking-[0.073em] text-black uppercase lg:mt-[calc(var(--u)*2.2)] lg:max-w-[calc(var(--u)*15.5)] lg:text-[calc(var(--u)*1.25)]">
          <Rise delay={0.4}>{content.caption}</Rise>
        </p>
      </div>

      <div className="relative mx-auto h-[110vw] w-[62vw] overflow-hidden lg:absolute lg:top-0 lg:left-[calc(var(--u)*42.36)] lg:mx-0 lg:h-full lg:w-[calc(var(--u)*17.57)]">
        <div
          ref={trackRef}
          className="flex flex-col gap-[16vw] will-change-transform lg:gap-[calc(var(--u)*4.72)]"
        >
          {loop.map((item, index) => (
            <div
              key={index}
              className="h-[82vw] shrink-0 border border-[#70593f] lg:h-[calc(var(--u)*23.26)]"
            >
              <MediaFrame
                image={item.image}
                label={`Selected work ${(index % list.length) + 1}`}
                className="h-full w-full"
                tone={
                  index % 3 === 0 ? "warm" : index % 3 === 1 ? "dark" : "light"
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="border border-[#70593f] lg:absolute lg:top-[calc(var(--u)*6.8)] lg:left-[calc(var(--u)*62.5)] lg:w-[calc(var(--u)*33.1)]">
        <MediaFrame
          image={content.feature ?? null}
          label="Selected work"
          className="aspect-[477/633] w-full"
          tone="warm"
        />
      </div>
    </section>
  );
}
