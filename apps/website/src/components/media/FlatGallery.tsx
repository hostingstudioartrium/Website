"use client";

import { clsx } from "clsx";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Photo } from "@/components/media/Photo";
import { PHONE_QUERY, phonePhoto, photoForScreen } from "@/lib/media";
import type { GalleryPhoto } from "@/lib/gallery";
import styles from "./FlatGallery.module.css";

// The same rule as Tailwind's lg: a wide enough screen that is not upright.
const DESKTOP = "(min-width: 1024px) and (min-aspect-ratio: 1/1)";

/** How long each photo stays before the next one fades in. The fade itself is in the CSS file. */
const SHOW_MS = 3000;

type Props = {
  photos: GalleryPhoto[];
  className?: string;
};

export default function FlatGallery({ photos, className = "" }: Props) {
  // The photo before this one stays underneath while the new one fades in over it.
  const [{ index, previous }, setShown] = useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  // True while a finger is on the row of small photos, so the row never moves against it.
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const photo = photos[index];

  const choose = useCallback((next: number) => {
    const i = (next + photos.length) % photos.length;
    setShown((shown) => (shown.index === i ? shown : { index: i, previous: shown.index }));
    const row = strip.current;
    const thumb = row?.children[i] as HTMLElement | undefined;
    if (row && thumb) {
      row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
    }
  }, [photos.length]);

  useEffect(() => {
    if (!frame.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), { threshold: 0.3 });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  // Goes to the next photo by itself, only while the gallery is on screen, so nobody downloads photos they never see.
  // Choosing a photo starts the wait again. It stays still for visitors who asked their device for less motion.
  useEffect(() => {
    if (!inView || held || photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = photos[(index + 1) % photos.length];
    if (!next) return;

    // Loaded now, so it is ready when its turn comes. On a slow connection the change waits for it.
    const image = new Image();
    image.src = window.matchMedia(DESKTOP).matches ? next.wide : photoForScreen(next.phone ?? next.wide);
    const ready = image.decode().catch(() => undefined); // a photo that fails to load must not stop the gallery

    let cancelled = false;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      window.clearInterval(timer);
      void ready.then(() => {
        if (!cancelled) choose(index + 1);
      });
    }, SHOW_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [inView, held, index, photos, choose]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") choose(index + 1);
    if (e.key === "ArrowLeft") choose(index - 1);
  };

  if (!photo) return null;

  return (
    <section className={`${styles.gallery} ${className}`} aria-label="Project gallery" onKeyDown={onKey}>
      <div className={styles.frame} data-upright={photo.phone !== null} ref={frame}>
        {[previous, index].map((i) => {
          const layer = i === null ? undefined : photos[i];
          if (!layer) return null;
          const current = i === index;
          return (
            <picture key={i}>
              <source media={DESKTOP} srcSet={layer.wide} />
              <source media={PHONE_QUERY} srcSet={phonePhoto(layer.phone ?? layer.wide)} />
              <img
                className={clsx(styles.photo, current && previous !== null && styles.fadeIn)}
                src={layer.phone ?? layer.wide}
                alt={current ? layer.name : ""}
                draggable={false}
              />
            </picture>
          );
        })}
      </div>

      <div
        className={styles.strip}
        ref={strip}
        onTouchStart={() => setHeld(true)}
        onTouchEnd={() => setHeld(false)}
        onTouchCancel={() => setHeld(false)}
      >
        {photos.map((p, i) => (
          <button key={i} type="button" onClick={() => choose(i)} aria-label={p.name} aria-current={i === index}>
            <span className={styles.thumb}>
              <Photo src={p.thumb} alt="" draggable={false} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
