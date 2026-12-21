"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { playOnEnter } from "@/components/animations/playOnEnter";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SECONDS = 1.8; // how long the counting takes

type Props = {
  /** The finished text, for example "250+", "4M" or "4.5M". Text without a number is shown as it is. */
  value: string;
  /** Seconds to wait, so counters next to each other follow one another. */
  delay?: number;
};

// A number that counts up from 0 when it scrolls into view, once on the way down (see playOnEnter). What stands before
// and after the number (+, %, M) stays. The page itself holds the finished text, so search engines and visitors with
// reduced motion see that; screen readers read the finished text, not the counting.
export function CountUp({ value, delay = 0 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const element = ref.current;
      const match = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(value);
      if (!element || !match) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const [, before = "", digits = "", after = ""] = match;
      const end = Number(digits.replaceAll(",", ""));
      const decimals = digits.split(".")[1]?.length ?? 0;
      const format = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: digits.includes(","),
      });
      const counter = { number: 0 };
      const show = () => {
        element.textContent = `${before}${format.format(counter.number)}${after}`;
      };

      show();
      const timeline = gsap.timeline({ paused: true });
      timeline.fromTo(
        counter,
        { number: 0 },
        {
          number: end,
          duration: SECONDS,
          ease: "power2.out",
          onUpdate: show,
          onComplete: () => {
            element.textContent = value; // exactly as typed in the admin
          },
        },
        delay,
      );
      playOnEnter(element, timeline, "top 85%");
      return () => {
        element.textContent = value;
      };
    },
    { scope: ref, dependencies: [value, delay], revertOnUpdate: true },
  );

  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </>
  );
}
