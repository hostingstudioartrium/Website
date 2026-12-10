import gsap from "gsap";
import { cn } from "@/lib/utils";
import { LOGO_PIECES, LOGO_RATIO } from "./pieces";

const FLIGHT = 0.6; // timeline units: a piece flying in
const SETTLE = 0.4; // timeline units: after it lands, it squashes, springs back and rests before the next one

/**
 * The ARTRIUM logo in five pieces, drawn in place. Size and place it with `className`; it keeps the logo's
 * proportions. The pieces are brought in by addLogoAssembly, inside the timeline of the section that shows the logo.
 * Without that (reduced motion) the logo is simply whole.
 */
export function ArtriumBrokenLogo({ className }: { className?: string }) {
  return (
    <div data-broken-logo className={cn("relative", className)} style={{ aspectRatio: LOGO_RATIO }}>
      <span className="sr-only">ARTRIUM Studio</span>

      {LOGO_PIECES.map((piece) => (
        <div
          key={piece.name}
          data-piece
          className="absolute will-change-transform"
          style={{ left: `${piece.left}%`, top: `${piece.top}%`, width: `${piece.width}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed file from public/, drawn exactly as it is */}
          <img
            data-squash
            src={piece.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="block w-full origin-bottom select-none"
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Adds the logo coming together to `timeline`, starting at `position`, one piece after another in the order of
 * LOGO_PIECES (ART, arch, R, IUM, STUDIO). Each piece stays hidden until its turn, so none can be seen waiting off
 * screen over another section. A piece flies in on an arc, lands with a squash (wider and flatter for a moment) and
 * springs back, and the logo jolts from the impact. In a scrubbed timeline every stretch of scrolling brings in the
 * next piece. Returns the time at which it is done.
 */
export function addLogoAssembly(timeline: gsap.core.Timeline, logo: HTMLElement, position = 0) {
  const pieces = gsap.utils.toArray<HTMLElement>(logo.querySelectorAll("[data-piece]"));
    let time = position;

  pieces.forEach((piece, index) => {
    const { from, spin } = LOGO_PIECES[index]!;
    const start = time;
    const land = start + FLIGHT;
    const squash = piece.querySelector<HTMLElement>("[data-squash]");
    // Functions, so the distances are measured again when ScrollTrigger refreshes after a resize.
    const startX = () => window.innerWidth * from.x;
    const startY = () => window.innerHeight * from.y;

    // Hidden until its turn (and again if the reader scrolls back before it).
    timeline.fromTo(piece, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, start);

    // The flight: sideways it slows down as it arrives; up and down it falls faster (from above) or rises and eases
    // off (from below), so the path is an arc, not a straight line. It turns upright on the way.
    timeline.fromTo(piece, { x: startX, rotation: spin }, { x: 0, rotation: 0, duration: FLIGHT, ease: "power2.out" }, start);
    timeline.fromTo(piece, { y: startY }, { y: 0, duration: FLIGHT, ease: from.y < 0 ? "power2.in" : "power3.out" }, start);

    // The landing: squashed flat for a moment (from its bottom edge), then springing back.
    if (squash) {
      timeline.fromTo(squash, { scaleX: 1, scaleY: 1 }, { scaleX: 1.16, scaleY: 0.8, duration: 0.07, ease: "power1.out" }, land);
      timeline.to(squash, { scaleX: 1, scaleY: 1, duration: 0.3, ease: "elastic.out(1, 0.4)" }, land + 0.07);
    }

 
    timeline.fromTo(logo, { y: 0 }, { y: 10, duration: 0.05, ease: "power1.out" }, land);
    timeline.to(logo, { y: 0, duration: 0.25, ease: "power2.out" }, land + 0.05);

    time += FLIGHT + SETTLE;
  });

  return time;
}