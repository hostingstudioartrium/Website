"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { depthProjects as projects } from "./depthProjects";
import styles from "./DepthGallery.module.css";

type Props = {
  /** Folder inside /public that holds the images */
  basePath?: string;
  /** How far the picture moves. 1 is the default. */
  strength?: number;
  className?: string;
};

// How far the picture can move, as a share of its own size. Moving the whole flat picture never bends it,
// so people in the picture keep their shape.
const SHIFT_X = 3;
const SHIFT_Y = 2;

export default function FlatGallery({ basePath = "/gallery-depth", strength = 1, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const picture = useRef<HTMLImageElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const eased = useRef({ x: 0, y: 0 });
  const project = projects[index];

  // Animation loop: ease the picture towards the pointer, or sway gently when there isn't one.
  useEffect(() => {
    const el = picture.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const sway = still.matches ? { x: 0, y: 0 } : { x: Math.sin(now / 1900) * 0.55, y: Math.cos(now / 2600) * 0.3 };
      const target = pointer.current ?? sway;
      const k = 1 - Math.exp(-dt / 140);
      const e = eased.current;
      e.x += (target.x - e.x) * k;
      e.y += (target.y - e.y) * k;
      el.style.transform = `translate3d(${(e.x * SHIFT_X * strength).toFixed(3)}%, ${(e.y * SHIFT_Y * strength).toFixed(3)}%, 0)`;
      frame = requestAnimationFrame(tick);
    };

    // Only run while the gallery is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [strength]);

  const choose = (next: number) => {
    const i = (next + projects.length) % projects.length;
    setIndex(i);
    const row = strip.current;
    const thumb = row?.children[i] as HTMLElement | undefined;
    if (row && thumb) {
      row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
    }
  };

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    pointer.current = {
      x: clamp(((e.clientX - box.left) / box.width) * 2 - 1),
      y: clamp(((e.clientY - box.top) / box.height) * 2 - 1),
    };
  };
  const release = () => {
    pointer.current = null;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") choose(index + 1);
    if (e.key === "ArrowLeft") choose(index - 1);
  };

  return (
    <section className={`${styles.gallery} ${className}`} aria-label="Project gallery" onKeyDown={onKey}>
      <div className={styles.stage} onPointerMove={track} onPointerLeave={release} onPointerCancel={release}>
        <img
          ref={picture}
          className={styles.flat}
          src={`${basePath}/${project.id}.webp`}
          alt={project.name}
          draggable={false}
        />
      </div>

      <div className={styles.bar}>
        <button type="button" onClick={() => choose(index - 1)} aria-label="Previous project">
          <Arrow flip />
        </button>
        <p aria-live="polite">{project.name}</p>
        <button type="button" onClick={() => choose(index + 1)} aria-label="Next project">
          <Arrow />
        </button>
      </div>

      <div className={styles.strip} ref={strip}>
        {projects.map((p, i) => (
          <button key={p.id} type="button" onClick={() => choose(i)} aria-label={p.name} aria-current={i === index} title={p.name}>
            <img src={`${basePath}/${p.id}-thumb.webp`} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </section>
  );
}

const Arrow = ({ flip = false }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);
