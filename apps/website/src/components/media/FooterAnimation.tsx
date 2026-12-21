"use client";

import { useEffect, useRef } from "react";
import { LineSketch } from "@/components/media/LineSketch";

type Props = {
  /** Uploaded video, or null. Shown instead of the image when both are set. */
  video: string | null;
  /** Uploaded GIF or image, or null. */
  image: string | null;
};

/** The footer's animation: the one uploaded in the admin (Global, Footer), or else the built-in line drawing. */
export function FooterAnimation({ video, image }: Props) {
  if (video) return <FooterVideo src={video} />;
  if (image) {
    // multiply: a white background disappears into the footer's colour, so a drawing on white shows no box around it.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />;
  }
  return <LineSketch />;
}

function FooterVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  // Download and play only when the footer is on screen, so the video does not slow the page down.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return video.pause();
      if (still) video.preload = "auto"; // less motion: show the first frame, do not play
      else video.play().catch(() => {}); // refused (for example in battery saver): the first frame stays
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);

  // No blending here: videos keep their true colours.
  return <video ref={ref} src={src} muted loop playsInline preload="none" aria-hidden="true" className="h-full w-full object-contain" />;
}
