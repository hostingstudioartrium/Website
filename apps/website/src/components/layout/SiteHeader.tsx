"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectionData } from "@artrium/shared";
import { mediaUrl } from "@/lib/media";
import { useState } from "react";
import { cn } from "@/lib/utils";

// Locked header: fixed to the top of the viewport on every page.
// Logo, menu links and button come from the admin: Pages → Global → Header.
//
// Desktop sizes follow the Figma frame (1440px wide) in vw, so the header scales with the screen like the design:
// a design value of N px is N / 14.4 vw. The height (--header-h in globals.css) is 36% shorter than the Figma
// header and capped at 82px. Mobile keeps fixed sizes.

type Props = { content: SectionData<"global.header"> };

// "/what-we-create/" and "/what-we-create" should match the same nav item.
const normalise = (path: string) => path.replace(/\/+$/, "") || "/";

export function SiteHeader({ content }: Props) {
  const pathname = usePathname();
  const logo = mediaUrl(content.logo) ?? "/brand/artrium-logo.png";
  // Older saved content may not have the menu yet, so treat a missing list as empty.
  const navItems = Array.isArray(content.nav) ? content.nav.filter((item) => item.label.trim()) : [];
    const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="font-body fixed inset-x-0 top-0 z-50 bg-white">
      {/* Three columns: logo, centred nav, button. The equal outer columns keep the nav centred on the page. */}
      <div className="grid h-(--header-h) grid-cols-[1fr_auto_1fr] items-center px-6 lg:px-[4.44vw]">
        <Link href="/" aria-label="ARTRIUM Studio home" className="justify-self-start">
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

        <Link
          href={content.ctaLink || "/contact/"}
          className="hidden md:flex h-9 items-center justify-self-end rounded-full bg-umber px-4 text-[0.65rem] font-semibold tracking-[0.2em] text-white uppercase transition-colors hover:bg-ink lg:h-[2.2vw] lg:px-[1.08vw] lg:text-[0.83vw]"
        >
          {content.ctaText}
        </Link>
        {/*Phone only: opens and cloeses the mesnu.*/}
                <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="relative col-start-3 h-9 w-9 justify-self-end md:hidden"
        >
          {/* Top line: moves to the middle and turns into the top arm of the X. */}
          <span
            className={cn(
              "absolute inset-x-2 h-px bg-ink transition-all duration-300",
              menuOpen ? "top-1/2 rotate-45" : "top-[30%]",
            )}
          />
          {/* Middle line: fades out when open, so only the X is left. */}
          <span
            className={cn(
              "absolute inset-x-2 h-px bg-ink transition-all duration-300",
              menuOpen ? "top-1/2 opacity-0" : "top-1/2",
            )}
          />
          {/* Bottom line: moves to the middle and turns into the other arm of the X. */}
          <span
            className={cn(
              "absolute inset-x-2 h-px bg-ink transition-all duration-300",
              menuOpen ? "top-1/2 -rotate-45" : "top-[70%]",
            )}
          />
        </button>
      </div>
      {/* Phone only: the links, dropping down under the header*/}
            <nav
        id="mobile-menu"
        aria-label="Mobile"
        className={cn(
          "absolute inset-x-0 top-full bg-white px-6 pb-6 shadow-lg transition-[opacity,transform,visibility] duration-500 ease-in-out md:hidden",
          menuOpen
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-full opacity-0",
        )}
      >
        <ul>
          {navItems.map((item) => {
            const active = normalise(pathname) === normalise(item.href);
            return (
              <li key={item.href} className="border-b border-ink/10">
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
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
