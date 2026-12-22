"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Photo } from "@/components/media/Photo";
import { PHONE_QUERY, phonePhoto, photoForScreen } from "@/lib/media";
import type { GalleryPhoto } from "@/lib/gallery";
import styles from "./FlatGallery.module.css";

// The same rule as Tailwind's lg: a wide enough screen that is not upright.
const DESKTOP = "(min-width: 1024px) and (min-aspect-ratio: 1/1)";

type Props = {
  photos: GalleryPhoto[];
  /** Drawn behind the stand, inside the frame. */
  backdrop?: ReactNode;
  className?: string;
};

export default function FlatGallery({ photos, backdrop, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const photo = photos[index];

  // Load the photos on both sides ahead of time, so the arrows show them at once.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP).matches;
    for (const step of [1, -1]) {
      const next = photos[(index + step + photos.length) % photos.length];
      if (next) new Image().src = desktop ? next.wide : photoForScreen(next.phone ?? next.wide);
    }
  }, [index, photos]);

  const choose = (next: number) => {
    const i = (next + photos.length) % photos.length;
    setIndex(i);
    const row = strip.current;
    const thumb = row?.children[i] as HTMLElement | undefined;
    if (row && thumb) {
      row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") choose(index + 1);
    if (e.key === "ArrowLeft") choose(index - 1);
  };

  if (!photo) return null;

  return (
    <section className={`${styles.gallery} ${className}`} aria-label="Project gallery" onKeyDown={onKey}>
      <div className={styles.frame} data-upright={photo.phone !== null}>
        {photo.cutout && <div className={styles.waves}>{backdrop}</div>}
        <picture>
          <source media={DESKTOP} srcSet={photo.wide} />
          <source media={PHONE_QUERY} srcSet={phonePhoto(photo.phone ?? photo.wide)} />
          <img
            className={styles.photo}
            data-cutout={photo.cutout}
            src={photo.phone ?? photo.wide}
            alt={photo.name}
            draggable={false}
          />
        </picture>
      </div>

      <div className={styles.bar}>
        <button type="button" onClick={() => choose(index - 1)} aria-label="Previous project">
          <Arrow flip />
        </button>
        <p aria-live="polite">{photo.name}</p>
        <button type="button" onClick={() => choose(index + 1)} aria-label="Next project">
          <Arrow />
        </button>
      </div>

      <div className={styles.strip} ref={strip}>
        {photos.map((p, i) => (
          <button key={i} type="button" onClick={() => choose(i)} aria-label={p.name} aria-current={i === index} title={p.name}>
            <span className={styles.thumb}>
              <Photo src={p.thumb} data-cutout={p.cutout} alt="" draggable={false} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

const Arrow = ({ flip = false }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);
