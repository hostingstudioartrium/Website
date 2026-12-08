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
  let link = (event.target as Element | null)?.closest?.("a[href]");
  // While the tornado crosses, the browser sends clicks to the page root rather than the link under the
  // pointer. The header is in the same place on every page, so find the header link there by its position.
  if (!link && event.target === document.documentElement && "leafTornado" in document.documentElement.dataset) {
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

/** Sets the canvas to the screen size and returns its 2D context, its pixel ratio and the screen size. */
function fitCanvas(canvas: HTMLCanvasElement, lite: boolean) {
  const context = canvas.getContext("2d");
  const width = window.innerWidth;
  const height = window.innerHeight;
  // Lite: one canvas pixel per screen pixel, never more. (Not fewer either: without a graphics card, stretching
  // a smaller canvas up to the screen every frame costs more than it saves.)
  const ratio = lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  return { context, width, height, ratio };
}

// Autumn browns, rusts and ambers.
const COLOURS = ["#7a3b1c", "#8b4a24", "#a0522d", "#b5651d", "#c27c2c", "#6b2f16", "#d08a3a", "#9c4a1a"];
const LEAF = 50; // px: a leaf's height on screen at scale 1
const DURATION_S = 1.9;
const COLUMN_LEAVES = 680;
const SHED_LEAVES = 170;
// Lite mode, for computers drawing without a graphics card (hardware acceleration off, or a software renderer):
// about half the leaves, each a little bigger so the funnel still looks full.
const LITE_SHARE = 0.48;
const LITE_GROW = 1.25;
const SLOW_FRAME_MS = 24; // a typical frame slower than this in the first few means the computer needs lite mode

// Whether to start in lite mode: decided once, while the page is idle, from the name of the browser's renderer.
// A page change that runs slowly anyway also switches it on, for the rest of the visit.
let lite = false;
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|basic render|software|microsoft basic/i;
function detectLite() {
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) {
      lite = true;
      return;
    }
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (SOFTWARE_RENDERER.test(renderer)) lite = true;
  } catch {
    lite = true;
  }
}
const FALL_S = 2.2; // s the shed leaves keep drifting down after the tornado has crossed
const FADE_S = 0.8; // s at the end over which any leaves still on screen fade out
const MAX_WAIT_MS = 3000; // if the new page has not rendered by then, go ahead anyway
const CLIP_STEPS = 48; // keyframes for the edge between the pages
const EDGE_ROWS = 12;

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

// Drawn once per pixel ratio, a little larger than the biggest leaf on screen, so stamping them is cheap.
const spriteCache = new Map<number, Sprite[]>();
function leafSprites(ratio: number): Sprite[] {
  const cached = spriteCache.get(ratio);
  if (cached) return cached;
  const detail = ratio * 1.6;
  const sprites = COLOURS.map((colour) => {
    const image = document.createElement("canvas");
    image.width = image.height = Math.ceil(LEAF * detail);
    const context = image.getContext("2d");
    if (context) {
      const half = LEAF / 2;
      context.scale(detail, detail);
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
  spriteCache.set(ratio, sprites);
  return sprites;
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

/** Where `path` sits in the header menu, left to right (a sub-page counts as its section), or -1. */
function menuIndex(path: string): number {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("header nav a[href]")].map((a) => new URL(a.href).pathname);
  let found = -1;
  let longest = -1;
  links.forEach((link, index) => {
    const matches = link === "/" ? path === "/" : path === link || path.startsWith(link.endsWith("/") ? link : `${link}/`);
    if (matches && link.length > longest) {
      found = index;
      longest = link.length;
    }
  });
  return found;
}

/**
 * Builds the tornado: a funnel of maple leaves (wider at the top, narrower at the bottom, its axis swaying)
 * spins its way across the screen, left to right (`direction` 1) or right to left (-1). Leaves at the back of
 * the funnel are smaller and dimmer, those at the front larger and brighter; some are thrown out behind it and
 * drift down. Returns `draw` (the canvas at a given time, in seconds), `total` (when the last leaves are gone)
 * and the keyframes of the new page's outline: the part of the screen the funnel has crossed, its edge
 * following the swaying axis.
 */
function buildTornado(canvas: HTMLCanvasElement, direction: 1 | -1, liteMode: boolean) {
  const { context, width, height, ratio } = fitCanvas(canvas, liteMode);
  const columnCount = liteMode ? Math.round(COLUMN_LEAVES * LITE_SHARE) : COLUMN_LEAVES;
  const shedCount = liteMode ? Math.round(SHED_LEAVES * LITE_SHARE) : SHED_LEAVES;
  const grow = liteMode ? LITE_GROW : 1;
  let thin = false; // switched on mid-way if frames are slow: skip every other leaf from then on
  const sprites = leafSprites(ratio);
  const pick = () => sprites[Math.floor(Math.random() * sprites.length)]!;
  const top = Math.min(320, width * 0.22); // funnel radius at the top of the screen
  const bottom = Math.max(60, top * 0.32);
  const across = (x: number) => (direction === 1 ? x : width - x); // mirrors everything for right to left

  const swirlers: Swirler[] = Array.from({ length: columnCount }, (_, i) => ({
    sprite: pick(),
    height: Math.random(),
    rise: random(0.05, 0.2),
    // Half the leaves keep to the core, so the funnel is dense in the middle where the pages meet.
    radius: i % 2 === 0 ? random(0, 0.4) : random(0.45, 1.05),
    angle: random(0, Math.PI * 2),
    speed: random(4.5, 7.5),
    scale: random(0.7, 1.3) * grow,
    tumble: random(-6, 6),
    flipSpeed: random(5, 11),
    phase: random(0, Math.PI * 2),
  }));
  const shed: Shed[] = Array.from({ length: shedCount }, () => ({
    sprite: pick(),
    at: random(0.1, DURATION_S - 0.1),
    from: [random(-top * 0.6, top * 0.3), random(0, height * 0.9)],
    fling: [random(-240, 120), random(-160, 20)],
    sink: random(240, 400),
    swing: random(18, 46),
    swingSpeed: random(2, 3.4),
    scale: random(0.6, 1.1) * grow,
    tilt: random(0, Math.PI * 2),
    phase: random(0, Math.PI * 2),
  }));
  const xs = new Float32Array(columnCount);
  const ys = new Float32Array(columnCount);
  const depths = new Float32Array(columnCount);

  const start = -top - 80;
  const end = width + top + 80;
  const ease = gsap.parseEase("sine.inOut");
  const centreAt = (time: number) => start + (end - start) * ease(Math.min(1, time / DURATION_S));
  const sway = (y: number, time: number) => 36 * Math.sin(y / 170 + time * 2.2) + 14 * Math.sin(y / 61 - time * 3.1);
  const total = DURATION_S + FALL_S;

  // The new page's outline over time, for the browser to animate on its own (no work for the page each frame).
  const clipFrames: Keyframe[] = Array.from({ length: CLIP_STEPS + 1 }, (_, step) => {
    const time = (step / CLIP_STEPS) * DURATION_S;
    const centre = centreAt(time);
    const side = direction === 1 ? 0 : width;
    const points = [`${side}px 0px`];
    for (let row = 0; row <= EDGE_ROWS; row++) {
      const y = (row / EDGE_ROWS) * height;
      const x = Math.min(width, Math.max(0, centre + sway(y, time)));
      points.push(`${across(x).toFixed(1)}px ${y.toFixed(1)}px`);
    }
    points.push(`${side}px ${height}px`);
    return { clipPath: `polygon(${points.join(",")})`, offset: step / CLIP_STEPS };
  });

  const haze = context?.createLinearGradient(-top * 1.2, 0, top * 1.2, 0);
  haze?.addColorStop(0, "rgba(120,60,25,0)");
  haze?.addColorStop(0.5, "rgba(120,60,25,0.5)");
  haze?.addColorStop(1, "rgba(120,60,25,0)");

  const draw = (time: number) => {
    if (!context || !haze) return;
    const centre = centreAt(time);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    const fade = Math.min(1, Math.max(0, (total - time) / FADE_S));

    // Dust raised by the funnel: a soft brown haze along it.
    if (time <= DURATION_S) {
      context.setTransform(ratio, 0, 0, ratio, ratio * across(centre), 0);
      context.fillStyle = haze;
      context.fillRect(-top * 1.2, 0, top * 2.4, height);
    }

    // Leaves thrown out behind the funnel, drifting down over the new page as real leaves do: the throw dies
    // away in the air, they sink at a gentle steady speed, and sway and rock from side to side as they go.
    shed.forEach((leaf, i) => {
      const t = time - leaf.at;
      if (t < 0 || (thin && i % 2 === 1)) return;
      const drag = 1 - Math.exp(-t / 0.45); // how much of the throw the air has used up
      const swing = Math.sin(t * leaf.swingSpeed + leaf.phase);
      const x = across(centreAt(leaf.at) + leaf.from[0] + leaf.fling[0] * 0.45 * drag + leaf.swing * swing);
      const y = leaf.from[1] + leaf.sink * t + (leaf.fling[1] - leaf.sink) * 0.45 * drag;
      if (y > height + 40 || x < -40 || x > width + 40) return;
      const rock = 0.5 * Math.cos(t * leaf.swingSpeed + leaf.phase);
      drawLeaf(context, leaf.sprite, ratio, x, y, leaf.tilt + rock, Math.cos(t * 3 + leaf.phase), leaf.scale, fade);
    });
    if (time > DURATION_S) return;

    // The funnel: the back half first, then the front half over it.
    swirlers.forEach((leaf, i) => {
      const h = (((leaf.height - leaf.rise * time) % 1) + 1) % 1;
      const y = -40 + h * (height + 80);
      const radius = (top + (bottom - top) * h) * leaf.radius;
      const angle = leaf.angle + leaf.speed * (1.25 - 0.45 * (1 - h)) * time;
      xs[i] = across(centre + sway(y, time) + radius * Math.cos(angle));
      ys[i] = y;
      depths[i] = Math.sin(angle); // -1 at the back, 1 at the front
    });
    for (const front of [false, true]) {
      swirlers.forEach((leaf, i) => {
        const depth = depths[i]!;
        const x = xs[i]!;
        // Thinning keeps every other pair, so the core and the outer leaves thin out evenly.
        if (depth >= 0 !== front || x < -40 || x > width + 40 || (thin && (i >> 1) % 2 === 1)) return;
        const near = (depth + 1) / 2;
        drawLeaf(
          context,
          leaf.sprite,
          ratio,
          x,
          ys[i]!,
          leaf.tumble * time + leaf.phase,
          Math.cos(time * leaf.flipSpeed + leaf.phase),
          leaf.scale * (0.7 + 0.5 * near),
          0.7 + 0.3 * near,
        );
      });
    }
  };

  const lighten = () => {
    thin = true;
  };
  return { draw, total, clipFrames, lighten };
}

// Page change as an autumn tornado, using the browser's view transitions: the browser keeps a picture of the old
// page underneath, the new page renders live over it and shows only where the funnel has crossed. Going to a
// page further right in the header menu, it crosses left to right; going back towards the left, right to left.
// A click while it plays starts a fresh one. Browsers without view transitions, and visitors who ask for
// reduced motion, get plain page changes.
export function LeafTornado() {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendered = useRef<(() => void) | null>(null);
  const run = useRef(0); // which page change is current; older ones must not clean up after it
  const stopPlaying = useRef<(() => void) | null>(null);

  // Check once, while the browser is idle, whether it draws without a graphics card.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1500));
    idle(detectLite);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (typeof document.startViewTransition !== "function") return;
      const next = internalTarget(event);
      if (!next) return;
      event.preventDefault();
      event.stopPropagation();

      const id = ++run.current;
      stopPlaying.current?.();
      stopPlaying.current = null;
      const from = menuIndex(window.location.pathname);
      const to = menuIndex(new URL(next, window.location.href).pathname);
      const direction = from >= 0 && to >= 0 && to < from ? -1 : 1;

      const root = document.documentElement;
      flushSync(() => setActive(true)); // the leaf layer must exist before the browser pictures the old page
      const canvas = canvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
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
      const finish = () => {
        if (id === run.current) setActive(false);
      };
      void transition.ready
        .then(() => {
          if (id !== run.current || !canvas) return finish();
          const { draw, total, clipFrames, lighten } = buildTornado(canvas, direction, lite);
          const edge = root.animate(clipFrames, {
            duration: DURATION_S * 1000,
            easing: "linear",
            fill: "both",
            pseudoElement: "::view-transition-new(root)",
          });
          // The leaves keep time by the edge's own clock, which only starts once the browser shows the new page
          // (a moment after this): so the funnel always sits on the edge between the pages. Afterwards the same
          // clock carries on while the thrown leaves drift down.
          let origin: number | null = null;
          let frame = 0;
          let previous: number | null = null;
          const frameTimes: number[] = [];
          const tick = () => {
            const now = document.timeline.currentTime;
            if (origin === null && typeof edge.startTime === "number") origin = edge.startTime;
            const time = origin === null || typeof now !== "number" ? 0 : (now - origin) / 1000;
            // Watch the first frames of the crossing: if they are slow, thin the leaves out now and start in lite
            // mode from the next page change on.
            if (!lite && time > 0 && typeof now === "number") {
              if (previous !== null) frameTimes.push(now - previous);
              previous = now;
              if (frameTimes.length === 12) {
                const typical = [...frameTimes].sort((a, b) => a - b)[6]!;
                if (typical > SLOW_FRAME_MS) {
                  lite = true;
                  lighten();
                }
              }
            }
            draw(time);
            if (time < total) frame = requestAnimationFrame(tick);
            else finish();
          };
          frame = requestAnimationFrame(tick);
          stopPlaying.current = () => cancelAnimationFrame(frame);
        })
        .catch(finish);
      void transition.finished.finally(() => {
        if (id !== run.current) return;
        delete root.dataset.leafTornado;
        root.style.removeProperty("--leaf-duration");
        rendered.current = null;
        if (!stopPlaying.current) finish();
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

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
