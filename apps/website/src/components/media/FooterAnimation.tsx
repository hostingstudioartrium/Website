"use client";

import { useEffect, useRef, useState } from "react";
import { LineSketch } from "@/components/media/LineSketch";

type Props = {
  /** Uploaded video, or null. Shown instead of the image when both are set. */
  video: string | null;
  /** Uploaded MP4 for browsers that cannot show a transparent WebM (Safari, every browser on iPhone), or null. */
  safariVideo: string | null;
  /** Uploaded GIF or image, or null. */
  image: string | null;
};

/** The footer's animation: the one uploaded in the admin (Global, Footer), or else the built-in line drawing. */
export function FooterAnimation({ video, safariVideo, image }: Props) {
  if (video) return <FooterVideo key={video} src={video} fallback={safariVideo} />;
  if (image) {
    // multiply: a white background disappears into the footer's colour, so a drawing on white shows no box around it.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />;
  }
  return <LineSketch />;
}

/** True when the video's corners are solid, so its transparency was not decoded. False when it cannot be checked. */
function cornersAreSolid(video: HTMLVideoElement): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const context = canvas.getContext("2d");
  if (!context) return false;
  try {
    context.drawImage(video, 0, 0, 32, 32);
    return [[0, 0], [31, 0], [0, 31], [31, 31]].every(([x = 0, y = 0]) => (context.getImageData(x, y, 1, 1).data[3] ?? 0) > 250);
  } catch {
    return false;
  }
}

function FooterVideo({ src, fallback }: { src: string; fallback: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [useFallback, setUseFallback] = useState(false);
  // Only a WebM with an MP4 beside it is checked. It stays hidden until then, so no black box flashes up.
  const check = fallback !== null && src.endsWith(".webm");
  const [ready, setReady] = useState(!check);
  const current = useFallback && fallback ? fallback : src;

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
  }, [current]);

  // No blending here: videos keep their true colours.
  return (
    <video
      ref={ref}
      src={current}
      crossOrigin={check ? "anonymous" : undefined} // lets the page read one frame for the check
      onLoadedData={(event) => {
        if (check && !useFallback && cornersAreSolid(event.currentTarget)) setUseFallback(true);
        else setReady(true);
      }}
      onError={() => {
        if (check) setUseFallback(true);
      }}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      className={`h-full w-full object-contain ${ready ? "" : "opacity-0"}`}
    />
  );
}
