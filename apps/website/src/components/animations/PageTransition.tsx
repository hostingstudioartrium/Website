"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { jumpToTop } from "./lenisStore";

const MAX_WAIT_MS = 4000; // if the new page has not rendered by then, go ahead anyway
const ENTRANCE_HOLD_MS = 1300; // time for the new page's first entrances (text and images rising) to finish

/** The internal page a click goes to, or null when the click should be left to the browser. */
function internalTarget(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  let link = (event.target as Element | null)?.closest?.("a[href]");
  // While a page change plays, the browser sends clicks to the page root rather than the link under the pointer.
  // The header is in the same place on every page, so find the header link there by its position.
  if (!link && event.target === document.documentElement && "pageArch" in document.documentElement.dataset) {
    link = [...document.querySelectorAll("header a[href]")].find((candidate) => {
      const box = candidate.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    });
  }
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/")) {
    return null;
  }
  if (url.pathname === window.location.pathname) return null; // same page, or a #section on it
  return url.pathname + url.search + url.hash;
}


/** Resolves when the fonts and the images on the first screen are ready (or after 1 second at most). */
async function firstScreenReady() {
  await document.fonts.ready;
  const visible = [...document.images].filter((img) => {
    const box = img.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  });
  await Promise.race([
    Promise.all(visible.map((img) => img.decode().catch(() => undefined))),
    new Promise((resolve) => setTimeout(resolve, 1000)),
  ]);
}
// Page change as an arch: the old page sinks back and darkens, and the new page rises over it through an
// arch-shaped opening that widens to fill the screen. The header stays still. The motion itself is CSS
// (the "page-arch" rules at the end of globals.css); this component only starts the browser's view transition
// and tells it when the new page has rendered. Browsers without view transitions, and visitors who ask for
// reduced motion, get plain page changes.
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const rendered = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (typeof document.startViewTransition !== "function") return;
      const next = internalTarget(event);
      if (!next) return;
      event.preventDefault();
      event.stopPropagation(); // the header menu closes itself when the page changes (SiteHeader.tsx)

      const root = document.documentElement;
      root.dataset.pageArch = "";
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            rendered.current = resolve;
            window.setTimeout(resolve, MAX_WAIT_MS);
            // The browser has pictured the old page, so the live page can move now without anyone seeing it. Go to
            // the top first: otherwise the new page is built at the old page's scroll position, and its scroll
            // animations take themselves as already scrolled past and show their finished state.
            jumpToTop();
            router.push(next);
          }),
      );
      void transition.finished.finally(() => {
        delete root.dataset.pageArch;
        rendered.current = null;
        window.dispatchEvent(new Event("page-transition-end"));
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  // The new page has rendered: the browser may picture it and start the animation. (Not on an animation frame:
  // the browser holds frames back until this resolves.)
  useEffect(() => {
    const done = rendered.current;
    if (!done) return;
    rendered.current = null;
    let cancelled = false;
    void firstScreenReady()
      .then(() => new Promise((resolve) => setTimeout(resolve, ENTRANCE_HOLD_MS)))
      .then(() => {
        if (!cancelled) done();
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
