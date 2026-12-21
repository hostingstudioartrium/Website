"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  /** The background image or video. */
  background: ReactNode;
  /** The headline and the line under it. */
  text: ReactNode;
};

// The opening, in seconds. Change these to make it slower or faster.
const BLACK = 0.5; // only the text, on black
const APPEAR = 1; // the image comes up, dim, behind the text
const TOGETHER = 0.5; // text and image together
const CLEAR = 1; // the image brightens fully while the text fades away
const DIM = 0.4; // how bright the image is while the text is on it

const event = (target: EventTarget, name: string) =>
  new Promise<void>((resolve) => target.addEventListener(name, () => resolve(), { once: true }));

/** Resolves when nothing covers the page any more: the loading screen is gone and the page change has finished. */
async function pageVisible() {
  if (document.querySelector(".site-loader.opacity-100")) await event(window, "site-loader-end");
  if ("pageArch" in document.documentElement.dataset) await event(window, "page-transition-end");
}

/** Resolves when the image, or the first frame of the video, can be shown. */
async function mediaReady(media: HTMLImageElement | HTMLVideoElement) {
  if (media instanceof HTMLImageElement) {
    if (!(media.complete && media.naturalWidth > 0)) await event(media, "load");
  } else if (media.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await event(media, "loadeddata");
  }
}

// The home page's opening: text on black, then the image slowly appears behind it, then the image shows fully and the
// text fades away. It plays once each time the page opens. The text stays on the page for screen readers and search
// engines. Until the image has loaded the text stays, so visitors never see an empty black screen.
// Reduced motion: no opening, the text simply stands on the dimmed image.
export function HeroIntro({ background, text }: Props) {
  const backgroundRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useGSAP((_, contextSafe) => {
    const back = backgroundRef.current;
    const words = textRef.current;
    if (!back || !words || !contextSafe) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the CSS below shows the still version

    // The image and the video can both be in the page (phones show the image): take the one that is displayed.
    const media = [...back.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img, video")].find(
      (element) => getComputedStyle(element).display !== "none",
    );
    if (!media) {
      gsap.set(back, { opacity: DIM }); // nothing uploaded: keep the text
      return;
    }

    let cancelled = false;
    const play = contextSafe(() => {
      gsap
        .timeline({ delay: BLACK })
        .to(back, { opacity: DIM, duration: APPEAR, ease: "sine.inOut" })
        .to(back, { opacity: 1, duration: CLEAR, ease: "sine.inOut" }, `+=${TOGETHER}`)
        .to(words, { opacity: 0, duration: CLEAR * 0.75, ease: "sine.inOut" }, "<");
    });
    void Promise.all([pageVisible(), mediaReady(media)]).then(() => {
      if (!cancelled) play();
    });
    return () => {
      cancelled = true;
    };
  });

  return (
    <>
      <div ref={backgroundRef} className="absolute inset-0 opacity-0 motion-reduce:opacity-40">
        {background}
      </div>
      <div ref={textRef} className="relative z-10">
        {text}
      </div>
    </>
  );
}
