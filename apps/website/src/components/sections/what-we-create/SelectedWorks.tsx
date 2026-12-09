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

  return (
    <section className="relative grid gap-12 bg-white px-6 py-16 lg:block lg:h-[56.94vw] lg:p-0 lg:mb-[1.8vw]">
      <div className="lg:absolute lg:top-[11.25vw] lg:left-[4.44vw]">
        <h2 className="font-didone text-4xl leading-[1.23] tracking-[0.047em] text-[#161615] uppercase lg:text-[3.33vw]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={index * 0.1}>
              {line}
            </Rise>
          ))}
        </h2>
        <p className="font-body mt-6 max-w-[16rem] text-sm leading-[1.22] tracking-[0.073em] text-black uppercase lg:mt-[2.2vw] lg:max-w-[15.5vw] lg:text-[1.25vw]">
          <Rise delay={0.4}>{content.caption}</Rise>
        </p>
      </div>

      <div className="relative mx-auto h-[110vw] w-[62vw] overflow-hidden lg:absolute lg:top-0 lg:left-[42.36vw] lg:mx-0 lg:h-full lg:w-[17.57vw]">
        <div
          ref={trackRef}
          className="flex flex-col gap-[16vw] will-change-transform lg:gap-[4.72vw]"
        >
          {loop.map((item, index) => (
            <div
              key={index}
              className="h-[82vw] shrink-0 border border-[#70593f] lg:h-[23.26vw]"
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

      <div className="border border-[#70593f] lg:absolute lg:top-[6.8vw] lg:left-[62.5vw] lg:w-[33.1vw]">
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
