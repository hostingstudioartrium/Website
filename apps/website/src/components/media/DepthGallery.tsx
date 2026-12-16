"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createDepthRenderer, type Picture } from "./depthRenderer";
import { depthProjects as projects } from "./depthProjects";
import styles from "./DepthGallery.module.css";

type Props = {
  /** Folder inside /public that holds the images */
  basePath?: string;
  /** How far the picture moves. 1 is the default; above about 1.5 thin details start to smear. */
  strength?: number;
  className?: string;
};

const SHIFT_X = 0.042;
const SHIFT_Y = 0.024;
const TILT = 0; // degrees: 0 turns off the tilt, so the picture only shifts

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

export default function DepthGallery({ basePath = "/gallery-depth", strength = 1, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false); // true when the browser has no WebGL
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const renderer = useRef<ReturnType<typeof createDepthRenderer>>(null);
  const eased = useRef({ x: 0, y: 0 });
  const cache = useRef(new Map<string, Promise<Picture>>());
  const project = projects[index];

  // Animation loop: ease towards the pointer, or sway gently when there isn't one.
  useEffect(() => {
    const el = canvas.current!;
    const r = createDepthRenderer(el);
    renderer.current = r;
    if (!r) {
      setFlat(true);
      return;
    }

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const sway = still.matches
        ? { x: 0, y: 0 }
        : { x: Math.sin(now / 1900) * 0.55, y: Math.cos(now / 2600) * 0.3 };
      const target = pointer.current ?? sway;
      const k = 1 - Math.exp(-dt / 140);
      const e = eased.current;
      e.x += (target.x - e.x) * k;
      e.y += (target.y - e.y) * k;
      r.draw(e.x * SHIFT_X * strength, e.y * SHIFT_Y * strength);
      el.style.transform = `perspective(1500px) rotateY(${e.x * TILT * strength}deg) rotateX(${-e.y * TILT * 0.6 * strength}deg)`;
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
      r.dispose();
      renderer.current = null;
    };
  }, [strength]);

  // Load the chosen project, then quietly fetch its neighbours.
  useEffect(() => {
    let cancelled = false;
    const fetchPicture = (i: number) => {
      const { id } = projects[(i + projects.length) % projects.length];
      let picture = cache.current.get(id);
      if (!picture) {
        picture = Promise.all([load(`${basePath}/${id}.webp`), load(`${basePath}/${id}-depth.webp`)]).then(
          ([colour, depth]) => ({ colour, depth }),
        );
        picture.catch(() => cache.current.delete(id));
        cache.current.set(id, picture);
      }
      return picture;
    };

    setReady(false);
    const faded = new Promise((done) => setTimeout(done, 180));
    Promise.all([fetchPicture(index), faded])
      .then(([picture]) => {
        if (cancelled || !renderer.current) return;
        renderer.current.setPicture(picture);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) eased.current.x = -1.4; // swing in
        setReady(true);
        fetchPicture(index + 1).catch(() => {});
        fetchPicture(index - 1).catch(() => {});
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [index, basePath, strength]);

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
      <div
        className={styles.stage}
        onPointerMove={track}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        <canvas
          ref={canvas}
          className={styles.canvas}
          data-ready={ready}
          hidden={flat}
          role="img"
          aria-label={project.name}
        />
        {flat && <img className={styles.flat} src={`${basePath}/${project.id}.webp`} alt={project.name} />}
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
          <button
            key={p.id}
            type="button"
            onClick={() => choose(i)}
            aria-label={p.name}
            aria-current={i === index}
            title={p.name}
          >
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
