"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// The footer sketch: a ribbon of curved lines rising from a tilted block on the left, with vertical ribs on the
// right, a dimension line and a small figure standing on the ground. Lines are drawn one after another, the
// figure appears, the drawing holds, then it fades and starts again.
const lines = [
  "M20 132 L430 132", // ground
  "M36 98 L68 110 L62 128 L44 130 Z", // tilted block
  "M68 112 C120 128, 150 118, 200 78 S 280 22, 332 128", // outer ribbon
  "M66 118 C128 134, 165 112, 212 74 S 292 40, 332 130", // second ribbon
  "M86 122 C140 130, 180 104, 232 62 S 298 46, 330 124", // third ribbon
  "M60 104 C112 120, 150 100, 190 108", // inner ribbon
  "M150 110 L185 80", // hatching
  "M175 112 L215 70",
  "M200 118 L240 84",
  "M120 116 L158 96",
  "M296 30 L296 132", // ribs
  "M304 36 L304 132",
  "M312 40 L312 132",
  "M320 46 L320 132",
  "M328 54 L328 132",
  "M355 18 L355 132", // dimension line
  "M350 18 L360 18",
  "M350 132 L360 132",
];

export function LineSketch() {
  const containerRef = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const paths = gsap.utils.toArray<SVGPathElement>("[data-sketch-line]");
      const figure = gsap.utils.toArray<SVGElement>("[data-sketch-figure]");
      if (paths.length === 0) return;

      const lengthOf = (_index: number, element: Element) => (element as SVGGeometryElement).getTotalLength();

      gsap.set(paths, { strokeDasharray: lengthOf, strokeDashoffset: lengthOf });
      gsap.set(figure, { autoAlpha: 0 });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(paths, { strokeDashoffset: 0 });
        gsap.set(figure, { autoAlpha: 1 });
        return;
      }

      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
      timeline
        .to(paths, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", stagger: 0.18 })
        .to(figure, { autoAlpha: 1, duration: 0.6, ease: "power1.out" })
        .to({}, { duration: 2.4 })
        .to([...paths, ...figure], { opacity: 0, duration: 0.9, ease: "power1.in" })
        .set(paths, { strokeDashoffset: lengthOf, opacity: 1 })
        .set(figure, { autoAlpha: 0, opacity: 1 });
    },
    { scope: containerRef },
  );

  return (
    <svg
      ref={containerRef}
      viewBox="0 0 450 160"
      role="img"
      aria-label="A ribbon of lines rising from a block, drawn line by line, with a figure standing on the ground"
      className="h-full w-full"
      fill="none"
      stroke="#1d1b1a"
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {lines.map((d, index) => (
        <path key={index} data-sketch-line d={d} strokeOpacity={index < 2 ? 0.9 : 0.55} />
      ))}
      <g data-sketch-figure fill="#1d1b1a" stroke="none">
        <circle cx="265" cy="108" r="2.6" />
        <path d="M263 113 L267 113 L268 128 L262 128 Z" />
      </g>
    </svg>
  );
}
