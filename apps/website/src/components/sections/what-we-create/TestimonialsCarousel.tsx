"use client";

import { useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { SectionData } from "@artrium/shared";
import { playOnEnter } from "@/components/animations/playOnEnter";
import { MediaFrame } from "@/components/media/MediaFrame";
import { cn } from "@/lib/utils";
import { Rise } from "@/components/animations/Rise";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = { content: SectionData<"wcw.testimonials"> };

// The selected testimonial's image stands in the middle, with its card overlapping the bottom of the image. The
// previous and next testimonials sit either side, smaller, and can be clicked; the arrows step through them.
// Figma (1440 frame, sizes in vw = px / 14.4): image 466×699, centre card 509×317, side cards 319×246.
export function TestimonialsCarousel({ content }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const swapRef = useRef<HTMLDivElement>(null);
  const items = content.items;
  const total = items.length;
  const [active, setActive] = useState(0);

  const at = (offset: number) => items[(active + offset + total) % total];
  const current = at(0);
  const prev = total > 1 ? at(-1) : undefined;
  const next = total > 2 ? at(1) : undefined;

  const go = (delta: number) => {
    if (total < 2) return;
    setActive((i) => (i + delta + total) % total);
    if (
      swapRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      gsap.fromTo(
        swapRef.current,
        { autoAlpha: 0.2, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" },
      );
    }
  };

  // Entrance on the way down: the image rises, then the cards.
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (
        !section ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const timeline = gsap.timeline({ paused: true });
      timeline
        .fromTo(
          "[data-testimonial-image]",
          { y: 60, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out" },
          0,
        )
        .fromTo(
          "[data-testimonial-card]",
          { y: 40, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.12,
          },
          0.4,
        );
      playOnEnter(section, timeline, "top 70%");
    },
    { scope: sectionRef },
  );

  if (!current) return null;

  // lg:[--u:1vw]: an ordinary scrolling section, so its desktop sizes follow the screen width and fill it.
  return (
    <section
      ref={sectionRef}
      className="overflow-hidden bg-white px-6 pt-8 pb-16 lg:px-0 lg:[--u:1vw] lg:pt-[calc(var(--u)*1)] lg:pb-[calc(var(--u)*3.2)]"
    >
      <h2 className="font-didone text-center text-3xl leading-none tracking-[0.19em] text-black uppercase lg:text-[calc(var(--u)*3.33)]">
        <Rise>{content.heading}</Rise>
      </h2>

      <div ref={swapRef}>
        <div
          data-testimonial-image
          className="mx-auto mt-8 w-full max-w-sm lg:mt-[calc(var(--u)*2.57)] lg:w-[calc(var(--u)*32.4)] lg:max-w-none"
        >
          <MediaFrame
            image={current.image ?? content.featureImage}
            label={current.title || "Testimonial"}
            className="aspect-[2/3] w-full lg:aspect-auto lg:h-[calc(var(--u)*48.5)]"
            tone="light"
          />
        </div>

        <div className="relative mt-[-4rem] lg:mt-[calc(var(--u)*-13.75)] lg:h-[calc(var(--u)*22)]">
          <ArrowButton
            label="Previous testimonial"
            onClick={() => go(-1)}
            className="left-0 lg:left-[calc(var(--u)*4.44)]"
          >
            <ArrowLeft className="size-4 lg:size-[calc(var(--u)*1.3)]" strokeWidth={2.5} />
          </ArrowButton>
          <ArrowButton
            label="Next testimonial"
            onClick={() => go(1)}
            className="right-0 lg:right-[calc(var(--u)*4.44)]"
          >
            <ArrowRight className="size-4 lg:size-[calc(var(--u)*1.3)]" strokeWidth={2.5} />
          </ArrowButton>

          {prev && (
            <SideCard
              quote={prev.quote}
              onClick={() => go(-1)}
              label="Show previous testimonial"
              className="lg:left-[calc(var(--u)*7.22)]"
            />
          )}
          {next && (
            <SideCard
              quote={next.quote}
              onClick={() => go(1)}
              label="Show next testimonial"
              className="lg:right-[calc(var(--u)*7.3)]"
            />
          )}

          <div
            data-testimonial-card
            className="relative z-10 mx-auto w-[88%] rounded-xl border border-[#ba9e7e] bg-paper px-6 pt-8 pb-12 text-center shadow-[0_0.6vw_1.4vw_rgba(29,27,26,0.18)] lg:h-[calc(var(--u)*22)] lg:w-[calc(var(--u)*35.35)] lg:rounded-[calc(var(--u)*0.7)] lg:px-0 lg:pt-[calc(var(--u)*2.36)] lg:pb-0"
          >
            {current.title && (
              <p className="font-body text-xl leading-none tracking-[0.075em] text-black uppercase lg:text-[calc(var(--u)*2.08)]">
                {current.title}
              </p>
            )}
            <p className="font-body mx-auto mt-6 max-w-xs text-sm leading-[1.29] text-black lg:mt-[calc(var(--u)*2.9)] lg:w-[calc(var(--u)*17.8)] lg:max-w-none lg:text-[calc(var(--u)*0.97)]">
              {current.quote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SideCard({
  quote,
  onClick,
  label,
  className,
}: {
  quote: string;
  onClick: () => void;
  label: string;
  className: string;
}) {
  return (
    <button
      type="button"
      data-testimonial-card
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-[calc(var(--u)*2.5)] hidden h-[calc(var(--u)*17.1)] flex-col items-center justify-start w-[calc(var(--u)*22.15)] rounded-[calc(var(--u)*0.7)] border border-[#ba9e7e] bg-paper pt-[calc(var(--u)*4.86)] text-center shadow-[0_calc(var(--u)*0.4)_calc(var(--u)*1)_rgba(29,27,26,0.16)] transition-transform duration-500 hover:-translate-y-1 lg:flex",
        className,
      )}
    >
      <span className="font-body mx-auto block w-[calc(var(--u)*17.8)] text-[calc(var(--u)*0.97)] leading-[1.29] text-black">
        {quote}
      </span>
    </button>
  );
}

function ArrowButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-0 z-20 flex size-9 items-center justify-center rounded-full bg-terracotta text-white transition-colors hover:bg-ink lg:size-[calc(var(--u)*2.2)]",
        className,
      )}
    >
      {children}
    </button>
  );
}
