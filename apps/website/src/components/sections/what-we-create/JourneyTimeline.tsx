"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { SectionData } from "@artrium/shared";
import { playOnEnter } from "@/components/animations/playOnEnter";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";
import { Rise } from "@/components/animations/Rise";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"wcw.journey"> };
type Milestone = SectionData<"wcw.journey">["milestones"][number];

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// The design breaks each title before its last word: "The First / Idea", "The Next / Chapter".
function splitTitle(title: string) {
  const words = title.trim().split(/\s+/);
  return words.length < 2
    ? title
    : `${words.slice(0, -1).join(" ")}\n${words.at(-1)}`;
}

// Journey timeline. Five cards in a row, each under its year. The selected card is taller, raised and terracotta,
// with the milestone's image faintly behind it. Click a card, or use the arrows, to select another.
// Figma (1440 frame, sizes in vw = px / 14.4): cards 221px wide and 249px apart, 440px tall (500px selected).
export function JourneyTimeline({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const milestones = content.milestones;
  const total = milestones.length;
  const [active, setActive] = useState(Math.min(2, Math.max(total - 1, 0)));

  // Entrance: the cards rise one after another when the section comes into view on the way down.
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (
        !section ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const cards = gsap.utils.toArray<HTMLElement>(
        "[data-journey-card]",
        section,
      );
      const timeline = gsap.timeline({ paused: true });
      timeline.fromTo(
        cards,
        { y: 60, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out", stagger: 0.1 },
      );
      playOnEnter(section, timeline, "top 70%");
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="overflow-hidden bg-white pt-16 pb-16 lg:pt-[4.86vw] lg:pb-[4.24vw]"
    >
      <h2 className="font-didone px-6 text-3xl leading-none tracking-[0.048em] text-black uppercase lg:pl-[4.375vw] lg:text-[2.78vw]">
        <Rise>{content.heading}</Rise>
      </h2>
      <ol className="mt-10 flex snap-x items-end gap-5 overflow-x-auto px-6 pb-6 lg:mt-[1.53vw] lg:gap-[1.94vw] lg:overflow-visible lg:pr-0 lg:pb-0 lg:pl-[7.71vw]">
        {milestones.map((item, index) => {
          const isActive = index === active;
          return (
            <li
              key={index}
              className={cn(
                "w-60 shrink-0 snap-start transition-transform duration-500 lg:w-[15.33vw]",
                isActive && "lg:-translate-y-[0.83vw]",
              )}
            >
              <div data-journey-card className="flex flex-col">
                <p
                  className={cn(
                    "font-mono text-sm leading-none tracking-[0.1em] transition-colors duration-500 lg:text-[0.97vw]",
                    isActive ? "font-semibold text-[#c15b3d]" : "text-umber",
                  )}
                >
                  {item.year}
                </p>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-3 block w-full transition-all duration-500 lg:mt-[0.9vw]",
                    isActive
                      ? "h-1 bg-[#c15b3d] lg:h-[0.28vw]"
                      : "h-0.5 bg-umber/25 lg:h-[0.14vw]",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={isActive}
                  aria-label={`${item.year}: ${item.title}`}
                  className={cn(
                    "relative mt-4 flex w-full flex-col overflow-hidden rounded-xl border text-left transition-all duration-500 lg:mt-[1vw] lg:rounded-[0.9vw]",
                    isActive
                      ? "h-[30rem] border-[#cf6e50] bg-[#cf6e50] p-5 text-white shadow-[0_1.5vw_3vw_-0.5vw_rgba(207,110,80,0.55)] lg:h-[34.72vw] lg:p-[1.74vw]"
                      : "h-[26rem] border-[#e2d4c3] bg-[#f9f6f2] p-4 shadow-[0_0.4vw_1.2vw_rgba(151,112,82,0.12)] hover:border-umber/40 lg:h-[30.56vw] lg:p-[1.46vw]",
                  )}
                >
                  {isActive && (
                    <ActiveBackdrop image={item.image} title={item.title} />
                  )}
                  <CardBody item={item} index={index} isActive={isActive} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// The selected card's background: its image, faint, under a terracotta wash, with corner marks at the top.
function ActiveBackdrop({
  image,
  title,
}: {
  image: string | null;
  title: string;
}) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {image && (
        <MediaFrame
          image={image}
          label={title}
          className="absolute inset-0 h-full w-full opacity-25 mix-blend-luminosity"
        />
      )}
      <span className="absolute inset-0 bg-gradient-to-b from-[#cf6e50]/70 via-[#c8664a]/80 to-[#c15b3d]/90" />
      <span className="absolute top-3 left-3 size-3 border-t border-l border-white/40 lg:top-[0.83vw] lg:left-[0.83vw] lg:size-[0.9vw]" />
      <span className="absolute top-3 right-3 size-3 border-t border-r border-white/40 lg:top-[0.83vw] lg:right-[0.83vw] lg:size-[0.9vw]" />
    </span>
  );
}

function CardBody({
  item,
  index,
  isActive,
}: {
  item: Milestone;
  index: number;
  isActive: boolean;
}) {
  const tag = item.tag ?? "";
  const kicker = item.kicker ?? "";
  return (
    <span className="relative flex h-full flex-col">
      <span
        className={cn(
          "relative block w-full overflow-hidden rounded-lg transition-all duration-500 lg:rounded-[0.55vw]",
          isActive
            ? "h-48 ring-1 ring-white/20 lg:h-[13.33vw]"
            : "h-44 lg:h-[12.22vw]",
        )}
      >
        <MediaFrame
          image={item.image}
          label={item.title}
          className="h-full w-full"
          tone={isActive ? "warm" : "light"}
        />
        {tag && (
          <span
            className={cn(
              "font-body absolute bottom-2 left-2 rounded-[3px] px-2 py-1 text-[0.6rem] leading-none tracking-[0.12em] uppercase lg:py-[0.3vw] lg:text-[0.625vw]",
              isActive
                ? "border border-white/20 bg-black/40 text-white lg:bottom-[0.76vw] lg:left-[0.76vw] lg:px-[0.62vw]"
                : "bg-[#f9f6f2]/90 text-[#1f1a18] lg:bottom-[0.55vw] lg:left-[0.55vw] lg:px-[0.55vw]",
            )}
          >
            {tag}
          </span>
        )}
      </span>

      <span
        className={cn(
          "flex items-end",
          isActive ? "mt-4 lg:mt-[1.08vw]" : "mt-4 lg:mt-[1.46vw]",
        )}
      >
        <span
          className={cn(
            "font-display leading-none font-light transition-all duration-500",
            isActive
              ? "text-5xl text-white lg:text-[3.33vw]"
              : "text-4xl text-[#c15b3d] lg:text-[2.5vw]",
          )}
        >
          {item.number}
        </span>
        {isActive && kicker && (
          <span className="font-body mb-1 ml-4 text-[0.6rem] tracking-[0.14em] whitespace-nowrap text-[#f4efe6]/80 uppercase lg:mb-[0.2vw] lg:ml-[1.53vw] lg:text-[0.69vw]">
            {kicker}
          </span>
        )}
      </span>

      <span
        className={cn(
          "font-body block font-semibold tracking-[0.02em] whitespace-pre-line uppercase transition-all duration-500",
          isActive
            ? "mt-4 text-xl leading-[1.25] text-white lg:mt-[1.39vw] lg:text-[1.67vw]"
            : "mt-4 text-lg leading-[1.35] text-[#1f1a18] lg:mt-[1.34vw] lg:text-[1.39vw]",
        )}
      >
        {splitTitle(item.title)}
      </span>
      <span
        className={cn(
          "font-body mt-3 block text-xs leading-[1.58] tracking-[-0.02em] lg:mt-[0.97vw] lg:text-[0.83vw]",
          isActive ? "text-white/90" : "text-[#362f2a]",
        )}
      >
        {item.body}
      </span>

      <span
        className={cn(
          "mt-auto block h-0.5 w-full lg:h-[0.14vw]",
          isActive ? "bg-white/25" : "bg-[#e2d4c3]/80",
        )}
      />
      <span
        className={cn(
          "font-body mt-3 flex items-center justify-between text-[0.65rem] lg:mt-[1.18vw]",
          isActive
            ? "text-white/90 lg:text-[0.76vw]"
            : "text-[#6e645e] lg:text-[0.69vw]",
        )}
      >
        Phase {ROMAN[index] ?? index + 1}
        <span
          aria-hidden="true"
          className={cn(
            "rounded-full",
            isActive
              ? "size-2 bg-white lg:size-[0.55vw]"
              : "size-1.5 bg-umber/50 lg:size-[0.42vw]",
          )}
        />
      </span>
    </span>
  );
}
