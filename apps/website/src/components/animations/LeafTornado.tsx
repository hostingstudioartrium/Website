"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** The internal page a click goes to, or null when the click should be left to the browser. */
function internalTarget(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/")) {
    return null;
  }
  if (url.pathname === window.location.pathname) return null; // same page, or a #section on it
  return url.pathname + url.search + url.hash;
}

/** Sets the canvas to the screen size and returns its 2D context, its pixel ratio and the screen size. */
function fitCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  return { context, width, height, ratio };
}

// Autumn browns, rusts and ambers.
const COLOURS = ["#7a3b1c", "#8b4a24", "#a0522d", "#b5651d", "#c27c2c", "#6b2f16", "#d08a3a", "#9c4a1a"];
const LEAF = 50; // px: a leaf's height on screen at scale 1
const DETAIL = 3;
const DURATION_S = 1.9;
const COLUMN_LEAVES = 680;
const SHED_LEAVES = 170;
const FALL_S = 2.2; // s the shed leaves keep drifting down after the tornado has crossed
const FADE_S = 0.8; // s at the end over which any leaves still on screen fade out
const MAX_WAIT_MS = 3000; // if the new page has not rendered by then, go ahead anyway

type Sprite = { image: HTMLCanvasElement; size: number };
type Swirler = {
  sprite: Sprite;
  height: number; // 0 (top of the screen) to 1 (bottom)
  rise: number; // how fast it climbs the funnel
  radius: number; // share of the funnel's width at its height
  angle: number;
  speed: number; // rad/s around the funnel
  scale: number;
  tumble: number;
  flipSpeed: number;
  phase: number;
};
type Shed = {
  sprite: Sprite;
  at: number; // s: when the funnel throws it out
  from: [number, number];
  fling: [number, number]; // px/s it is thrown with; the air slows it
  sink: number; // px/s: the steady speed it drifts down at
  swing: number; // px it sways from side to side
  swingSpeed: number;
  scale: number;
  tilt: number;
  phase: number;
};

// A maple leaf, as on the Canadian flag: eleven points, three main lobes and a short stem. Right half, top to
// stem, in a box from -1 to 1; the left half mirrors it.
const HALF: [number, number][] = [
  [0, -1],
  [0.13, -0.7],
  [0.27, -0.78],
  [0.2, -0.3],
  [0.46, -0.56],
  [0.52, -0.41],
  [0.74, -0.47],
  [0.64, -0.23],
  [0.84, -0.15],
  [0.5, 0.07],
  [0.57, 0.24],
  [0.26, 0.2],
  [0.29, 0.42],
  [0.05, 0.33],
  [0.04, 0.82],
];

function leafSprites(): Sprite[] {
  return COLOURS.map((colour) => {
    const image = document.createElement("canvas");
    image.width = image.height = LEAF * DETAIL;
    const context = image.getContext("2d");
    if (context) {
      const half = LEAF / 2;
      context.scale(DETAIL, DETAIL);
      context.translate(half, half);
      context.scale(half * 0.95, half * 0.95);
      context.beginPath();
      HALF.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
      [...HALF].reverse().forEach(([x, y]) => context.lineTo(-x, y));
      context.closePath();
      const shade = context.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1.2);
      shade.addColorStop(0, "#e0a050");
      shade.addColorStop(0.35, colour);
      shade.addColorStop(1, colour);
      context.fillStyle = shade;
      context.fill();
      // Veins from the stem to the three main lobes.
      context.strokeStyle = "rgba(60,25,10,0.35)";
      context.lineWidth = 0.05;
      context.beginPath();
      for (const [x, y] of [
        [0, -0.92],
        [0.78, -0.17],
        [-0.78, -0.17],
        [0.45, 0.15],
        [-0.45, 0.15],
      ] as const) {
        context.moveTo(0, 0.4);
        context.lineTo(x, y);
      }
      context.moveTo(0, 0.4);
      context.lineTo(0, 0.82);
      context.stroke();
    }
    return { image, size: LEAF };
  });
}

function drawLeaf(
  context: CanvasRenderingContext2D,
  sprite: Sprite,
  ratio: number,
  x: number,
  y: number,
  angle: number,
  flip: number,
  scale: number,
  alpha: number,
) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const sx = scale * (Math.abs(flip) < 0.1 ? 0.1 * Math.sign(flip || 1) : flip);
  context.setTransform(ratio * cos * sx, ratio * sin * sx, -ratio * sin * scale, ratio * cos * scale, ratio * x, ratio * y);
  context.globalAlpha = alpha * (flip < 0 ? 0.85 : 1);
  context.drawImage(sprite.image, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
}

/**
 * Plays the tornado: a funnel of maple leaves (wider at the top, narrower at the bottom, its axis swaying)
 * spins its way across the screen from left to right. Leaves at the back of the funnel are smaller and dimmer,
 * those at the front larger and brighter, and some are shed behind it and flutter down. `setClip` receives, each
 * frame, the outline of the screen left of the funnel's swaying axis: where the new page shows.
 */
function playTornado(canvas: HTMLCanvasElement, setClip: (clip: string) => void) {
  const { context, width, height, ratio } = fitCanvas(canvas);
  if (!context) return gsap.timeline();
  const sprites = leafSprites();
  const pick = () => sprites[Math.floor(Math.random() * sprites.length)]!;
  const top = Math.min(320, width * 0.22); // funnel radius at the top of the screen
  const bottom = Math.max(60, top * 0.32);

  const swirlers: Swirler[] = Array.from({ length: COLUMN_LEAVES }, (_, i) => ({
    sprite: pick(),
    height: Math.random(),
    rise: random(0.05, 0.2),
    // Half the leaves keep to the core, so the funnel is dense in the middle where the pages meet.
    radius: i % 2 === 0 ? random(0, 0.4) : random(0.45, 1.05),
    angle: random(0, Math.PI * 2),
    speed: random(4.5, 7.5),
    scale: random(0.7, 1.3),
    tumble: random(-6, 6),
    flipSpeed: random(5, 11),
    phase: random(0, Math.PI * 2),
  }));
  const shed: Shed[] = Array.from({ length: SHED_LEAVES }, () => ({
    sprite: pick(),
    at: random(0.1, DURATION_S - 0.1),
    from: [random(-top * 0.6, top * 0.3), random(0, height * 0.9)],
    fling: [random(-240, 120), random(-160, 20)],
    sink: random(240, 400),
    swing: random(18, 46),
    swingSpeed: random(2, 3.4),
    scale: random(0.6, 1.1),
    tilt: random(0, Math.PI * 2),
    phase: random(0, Math.PI * 2),
  }));

  const start = -top - 80;
  const end = width + top + 80;
  const ease = gsap.parseEase("power1.inOut");
  const centreAt = (time: number) => start + (end - start) * ease(Math.min(1, time / DURATION_S));
  const sway = (y: number, time: number) => 36 * Math.sin(y / 170 + time * 2.2) + 14 * Math.sin(y / 61 - time * 3.1);

  const total = DURATION_S + FALL_S;

  const draw = (time: number) => {
    const centre = centreAt(time);
    if (time <= DURATION_S) {
      const edge: string[] = ["0 0"];
      for (let y = 0; y <= height; y += height / 12) edge.push(`${Math.max(0, centre + sway(y, time)).toFixed(1)}px ${y.toFixed(1)}px`);
      edge.push(`0 ${height}px`);
      setClip(`polygon(${edge.join(",")})`);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    const fade = Math.min(1, Math.max(0, (total - time) / FADE_S));

    // Dust raised by the funnel: a soft brown haze along it.
    const haze = context.createLinearGradient(centre - top * 1.2, 0, centre + top * 1.2, 0);
    haze.addColorStop(0, "rgba(120,60,25,0)");
    haze.addColorStop(0.5, "rgba(120,60,25,0.5)");
    haze.addColorStop(1, "rgba(120,60,25,0)");
    context.fillStyle = haze;
    context.fillRect(centre - top * 1.2, 0, top * 2.4, height);

    // Leaves shed behind the funnel, drifting down over the new page as real leaves do: the throw dies away
    // in the air, they sink at a gentle steady speed, and sway and rock from side to side as they go.
    for (const leaf of shed) {
      const t = time - leaf.at;
      if (t < 0) continue;
      const drag = 1 - Math.exp(-t / 0.45); // how much of the throw the air has used up
      const swing = Math.sin(t * leaf.swingSpeed + leaf.phase);
      const x = centreAt(leaf.at) + leaf.from[0] + leaf.fling[0] * 0.45 * drag + leaf.swing * swing;
      const y = leaf.from[1] + leaf.sink * t + (leaf.fling[1] - leaf.sink) * 0.45 * drag;
      if (y > height + 40 || x < -40 || x > width + 40) continue;
      const rock = 0.5 * Math.cos(t * leaf.swingSpeed + leaf.phase);
      drawLeaf(context, leaf.sprite, ratio, x, y, leaf.tilt + rock, Math.cos(t * 3 + leaf.phase), leaf.scale, fade);
    }

    // The funnel, back to front.
    const placed = swirlers.map((leaf) => {
      const h = (((leaf.height - leaf.rise * time) % 1) + 1) % 1;
      const y = -40 + h * (height + 80);
      const radius = (top + (bottom - top) * h) * leaf.radius;
      const angle = leaf.angle + leaf.speed * (1.25 - 0.45 * (1 - h)) * time;
      const depth = Math.sin(angle); // -1 at the back, 1 at the front
      return { leaf, x: centre + sway(y, time) + radius * Math.cos(angle), y, depth };
    });
    placed.sort((a, b) => a.depth - b.depth);
    for (const { leaf, x, y, depth } of placed) {
      if (time > DURATION_S || x < -40 || x > width + 40) continue;
      const near = (depth + 1) / 2;
      drawLeaf(
        context,
        leaf.sprite,
        ratio,
        x,
        y,
        leaf.tumble * time + leaf.phase,
        Math.cos(time * leaf.flipSpeed + leaf.phase),
        leaf.scale * (0.7 + 0.5 * near),
        0.7 + 0.3 * near,
      );
    }
  };

  // Runs past the page change itself, so the shed leaves finish drifting down and fade out.
  const state = { time: 0 };
  return gsap.timeline().to(state, { time: total, duration: total, ease: "none", onUpdate: () => draw(state.time) });
}

// Page change as an autumn tornado. Uses the browser's view transitions: the browser keeps a picture of the old
// page underneath, the new page renders live over it, and is shown up to the funnel as it crosses.
// Browsers without view transitions, and visitors who ask for reduced motion, get plain page changes.
export function LeafTornado() {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendered = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (typeof document.startViewTransition !== "function") return;
      const next = internalTarget(event);
      if (!next) return;
      event.preventDefault();
      event.stopPropagation();

      const root = document.documentElement;
      flushSync(() => setActive(true)); // the leaf layer must exist before the browser pictures the old page
      root.dataset.leafTornado = "";
      root.style.setProperty("--leaf-duration", `${DURATION_S}s`);

      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            rendered.current = resolve;
            window.setTimeout(resolve, MAX_WAIT_MS);
            router.push(next);
          }),
      );
      // The leaf layer stays after the page change, until the last leaves have drifted down and faded.
      let timeline: gsap.core.Timeline | undefined;
      const finish = () => {
        root.style.removeProperty("--leaf-clip");
        setActive(false);
      };
      void transition.ready
        .then(() => {
          const canvas = canvasRef.current;
          if (!canvas) return finish();
          timeline = playTornado(canvas, (clip) => root.style.setProperty("--leaf-clip", clip));
          timeline.eventCallback("onComplete", finish);
        })
        .catch(finish);
      void transition.finished.finally(() => {
        delete root.dataset.leafTornado;
        root.style.removeProperty("--leaf-duration");
        rendered.current = null;
        if (!timeline) finish();
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [active, router]);

  // The new page has rendered: the browser may picture it and start the tornado. (Not on an animation frame:
  // the browser holds frames back until this resolves.)
  useEffect(() => {
    const done = rendered.current;
    if (!done) return;
    rendered.current = null;
    const timer = window.setTimeout(done, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] h-screen w-screen"
      style={{ viewTransitionName: "leaf-tornado" }}
    />
  );
}
