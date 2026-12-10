"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { SectionData } from "@artrium/shared";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

// Locked header: fixed to the top of the viewport on every page.
// Logo, menu links and button come from the admin: Pages → Global → Header.
//
// Desktop sizes follow the Figma frame (1440px wide) in vw, so the header scales with the screen like the design:
// a design value of N px is N / 14.4 vw. The height (--header-h in globals.css) is 36% shorter than the Figma
// header and capped at 82px. Mobile keeps fixed sizes.
// Below 768px the links move into an arch-shaped panel that opens from the bar (see the timeline below).

type Props = { content: SectionData<"global.header"> };

// "/what-we-create/" and "/what-we-create" should match the same nav item.
const normalise = (path: string) => path.replace(/\/+$/, "") || "/";

// The panel's shape, as a clip: closed it is a flat strip at the bottom edge, open it is the whole panel. The top
// corners are round (50% of the width and height), so while it rises it looks like an arch coming up out of the bar.
// The panel's shape, as a clip: closed it is a flat strip at the top edge, open it is the whole panel. The bottom
// corners are round (50% of the width and height), so while it drops down it looks like an arch unrolling from the bar.
const CLOSED_CLIP = "inset(0% 0% 100% 0% round 0% 0% 0% 0%)";
const OPEN_CLIP = "inset(0% 0% 0% 0% round 0% 0% 0% 0%)";

export function SiteHeader({ content }: Props) {
  const pathname = usePathname();
  const logo = mediaUrl(content.logo) ?? "/brand/artrium-logo.png";
  // Older saved content may not have the menu yet, so treat a missing list as empty.
  const navItems = Array.isArray(content.nav) ? content.nav.filter((item) => item.label.trim()) : [];

  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const archRef = useRef<SVGPathElement>(null);
  const linkRefs = useRef<HTMLAnchorElement[]>([]);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  // Builds the opening animation once. It is paused: the effect below plays it forwards or backwards.
  useGSAP(
    () => {
      const panel = panelRef.current;
      const arch = archRef.current;
      const links = linkRefs.current;
      if (!panel || !arch) return;

      // Reduced motion: the menu appears at once, with no movement.
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const speed = reduced ? 0 : 1;

      // Starting state: panel hidden and clipped flat, the arch line undrawn, the links below their lines.
      gsap.set(panel, { clipPath: CLOSED_CLIP, autoAlpha: 0 });
      gsap.set(arch, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(links, { yPercent: -120 });

      const tl = gsap.timeline({ paused: true });
      tl.to(panel, { autoAlpha: 1, duration: 0.01 }, 0)
        // 1. The panel drops down from the bar, unrolling like an arch.
        .to(panel, { clipPath: OPEN_CLIP, duration: 0.9 * speed, ease: "power4.out" }, 0)
        // 2. A thin terracotta arch draws itself across the panel.
        .to(arch, { strokeDashoffset: 0, duration: 1.1 * speed, ease: "power2.inOut" }, 0.2 * speed)
        // 3. The links rise out of their lines, one after another.
        .to(links, { yPercent: 0, duration: 0.7 * speed, ease: "power3.out", stagger: 0.08 * speed }, 0.35 * speed);

      timeline.current = tl;
      return () => {
        tl.kill();
        timeline.current = null;
      };
    },
    { scope: panelRef },
  );

  // Open: play forwards. Closed: play backwards, a little faster, so the panel is gone as the next page starts.
  useEffect(() => {
    const tl = timeline.current;
    if (!tl) return;
    tl.timeScale(menuOpen ? 1 : 1.35);
    if (menuOpen) tl.play();
    else tl.reverse();
  }, [menuOpen]);
    // A menu link: close the panel first, then go to the page. The first click is stopped and the panel rolls back up;
  // when it has finished, the link is clicked again, and that click is a normal one, so the page change starts then.
  const closeMenuThen = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!menuOpen) return; // the menu is already closed: a normal click
    event.preventDefault();
    const link = event.currentTarget;
    const tl = timeline.current;
    setMenuOpen(false);
    if (!tl) {
      link.click();
      return;
    }
    tl.eventCallback("onReverseComplete", () => {
      tl.eventCallback("onReverseComplete", null);
      link.click();
    });
  };
  return (
    <header
      className="font-body fixed inset-x-0 top-0 z-50 bg-white"
      onKeyDown={(event) => {
        if (event.key === "Escape") setMenuOpen(false);
      }}
    >
      {/* Three columns: logo, centred nav, button. The equal outer columns keep the nav centred on the page. */}
      <div className="grid h-(--header-h) grid-cols-[1fr_auto_1fr] items-center px-6 lg:px-[4.44vw]">
        <Link href="/" aria-label="ARTRIUM Studio home" className="justify-self-start" onClick={() => setMenuOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="ARTRIUM Studio" width={151} height={61} className="h-8 w-auto lg:h-[2.72vw]" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex lg:gap-[2.78vw]">
          {navItems.map((item) => {
            const active = normalise(pathname) === normalise(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? // Active: darker, bolder, wider tracking, with a short terracotta line centred below.
                      "relative text-xs font-semibold tracking-[0.18em] text-[#4a4540] uppercase after:absolute after:-bottom-2 after:left-1/2 after:h-0.5 after:w-[76%] after:-translate-x-1/2 after:bg-rust lg:text-[1.04vw] lg:after:-bottom-[0.55vw] lg:after:h-[0.14vw]"
                    : "text-xs tracking-[0.08em] text-[#7d7a76] uppercase transition-colors hover:text-terracotta lg:text-[1.04vw]"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="col-start-3 flex items-center gap-3 justify-self-end">
          <Link
            href={content.ctaLink || "/contact/"}
            onClick={() => setMenuOpen(false)}
                        className="hidden md:flex h-9 items-center rounded-full bg-umber px-4 text-[0.65rem] font-semibold tracking-[0.2em] text-white uppercase transition-colors hover:bg-ink lg:h-[2.2vw] lg:px-[1.08vw] lg:text-[0.83vw]"
          >
            {content.ctaText}
          </Link>

          {/* Phones only: three lines that turn into a cross while the menu is open. */}
          {navItems.length > 0 && (
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
              className="relative h-9 w-9 md:hidden"
            >
              <span
                className={cn(
                  "absolute inset-x-2 h-px bg-ink transition-all duration-300",
                  menuOpen ? "top-1/2 rotate-45" : "top-[30%]",
                )}
              />
              <span
                className={cn(
                  "absolute inset-x-2 h-px bg-ink transition-all duration-300",
                  menuOpen ? "top-1/2 opacity-0" : "top-1/2",
                )}
              />
              <span
                className={cn(
                  "absolute inset-x-2 h-px bg-ink transition-all duration-300",
                  menuOpen ? "top-1/2 -rotate-45" : "top-[70%]",
                )}
              />
            </button>
          )}
        </div>
      </div>

      {/* Phones only: the arch-shaped panel under the bar. GSAP opens and closes it (see the timeline above). */}
      <nav
        ref={panelRef}
        id="mobile-menu"
        aria-label="Mobile"
        className="invisible absolute inset-x-0 top-full overflow-hidden bg-white px-6 pb-6 shadow-lg md:hidden"
      >
        {/* The thin arch that draws itself across the panel. Decoration only. */}
        <svg aria-hidden="true" viewBox="0 0 200 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path
            ref={archRef}
            pathLength={1}
            d="M20 100 V56 A80 80 0 0 1 180 56 V100"
            fill="none"
            stroke="#b5651d"
            strokeOpacity="0.45"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ul className="relative z-10">
          {navItems.map((item, index) => {
            const active = normalise(pathname) === normalise(item.href);
            return (
              // overflow-hidden on each row: the link rises out of its own line, like the Rise text animation.
              <li key={item.href} className="overflow-hidden border-b border-ink/10">
                <Link
                  ref={(element) => {
                    if (element) linkRefs.current[index] = element;
                  }}
                  href={item.href}
                  onClick={closeMenuThen}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block px-3 py-4 text-sm tracking-[0.18em] uppercase transition-colors duration-300",
                    active ? "bg-[#e3cdb8] font-semibold text-ink" : "text-[#4a4540]",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}