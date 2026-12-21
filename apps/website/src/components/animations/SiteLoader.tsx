"use client";

import { useEffect, useState } from "react";

/** Longest the loading screen stays up, even if something on the page is still slow to load. */
const MAX_MS = 4000;

/**
 * The first screen a visitor sees: the ARTRIUM logo on the site's cream background. It fades out once the page
 * and its photos have loaded, or after MAX_MS at most. It is part of the first HTML, so it shows before any script runs.
 */
export function SiteLoader() {
  const [hiding, setHiding] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setHiding(true);
      window.dispatchEvent(new Event("site-loader-end")); // the hero's opening waits for this (HeroIntro)
      window.setTimeout(() => setGone(true), 600); // after the fade
    };

    const pageLoaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
    });
    const timer = window.setTimeout(finish, MAX_MS);
    Promise.all([pageLoaded, document.fonts.ready]).then(() => {
      window.clearTimeout(timer);
      finish();
    });
    return () => window.clearTimeout(timer);
  }, []);

  if (gone) return null;

  return (
    <div
      aria-hidden="true"
      className={`site-loader fixed inset-0 z-[1000] flex items-center justify-center bg-[#f7f1ec] transition-opacity duration-500 ${hiding ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/artrium-logo.png" alt="" width={151} height={61} className="site-loader-logo h-10 w-auto" />
    </div>
  );
}
