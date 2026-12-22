"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { BackSide, RepeatWrapping, SRGBColorSpace, Texture, type Group } from "three";
import { isSoftwareRendering } from "@/lib/softwareRendering";

// The images sit on the inside of a ring. The camera is at the centre, so edge panels
// are closer and look taller than the middle ones: that is the curved look.
const RADIUS = 5;
const PANEL_HEIGHT = 2.2;
const SLOTS = 12; // panels around the ring; images repeat to fill them
const SLOT_ANGLE = (Math.PI * 2) / SLOTS;
const GAP = 0.02; // gap between panels, in radians
const SPEED = 0.08; // radians per second; make it negative to spin the other way
const PLACEHOLDER = "#c9b8a6";

// One curved slice of the ring for slot `index`.
function panelArgs(index: number): [number, number, number, number, number, boolean, number, number] {
  return [RADIUS, RADIUS, PANEL_HEIGHT, 24, 1, true, index * SLOT_ANGLE + GAP / 2, SLOT_ANGLE - GAP];
}

// Photos can be huge (a camera gives 6000 x 4000). The graphics card needs a photo unpacked, and unpacking one that big
// on the page's main thread froze scrolling for 1-2 seconds. So each photo is downloaded and then unpacked AND shrunk
// to PHOTO_WIDTH by createImageBitmap, which does that work away from the main thread. Only the small copy reaches the
// graphics card, however big the upload is. The ring never shows a photo wider than this.
const PHOTO_WIDTH = 1280;
const photos = new Map<string, Promise<ImageBitmap>>(); // one download per photo, kept for the next visit

async function shrinkPhoto(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Photo ${url} answered ${response.status}`);
  const blob = await response.blob();
  // Turned upside down here because WebGL cannot flip an ImageBitmap itself (the texture says flipY = false).
  const bitmap = await createImageBitmap(blob, {
    resizeWidth: PHOTO_WIDTH,
    resizeQuality: "high",
    imageOrientation: "flipY",
  });
  if (bitmap.width <= PHOTO_WIDTH) return bitmap;
  // A browser that ignored resizeWidth: shrink it on a canvas instead (rare, and still far cheaper than the full photo).
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_WIDTH;
  canvas.height = Math.round((bitmap.height / bitmap.width) * PHOTO_WIDTH);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return createImageBitmap(canvas);
}

function loadPhoto(url: string): Promise<ImageBitmap> {
  let photo = photos.get(url);
  if (!photo) {
    photo = shrinkPhoto(url);
    photo.catch(() => photos.delete(url)); // try again next time instead of remembering the failure
    photos.set(url, photo);
  }
  return photo;
}

// One texture per photo (photos repeat around the ring), each sent to the graphics card once.
// A photo that cannot be loaded stays missing, and its panels stay plain.
function usePhotoTextures(urls: (string | null)[]): Map<string, Texture> {
  const [textures, setTextures] = useState(() => new Map<string, Texture>());
  const key = urls.join("\n");

  useEffect(() => {
    let live = true;
    const made: Texture[] = [];
    for (const url of new Set(urls)) {
      if (!url) continue;
      loadPhoto(url).then(
        (bitmap) => {
          if (!live) return;
          const texture = new Texture(bitmap);
          texture.flipY = false;
          texture.colorSpace = SRGBColorSpace;
          texture.wrapS = RepeatWrapping;
          texture.repeat.x = -1; // seen from inside the ring the image is mirrored; flip it back
          texture.needsUpdate = true;
          made.push(texture);
          setTextures((current) => new Map(current).set(url, texture));
        },
        () => {},
      );
    }
    return () => {
      live = false;
      for (const texture of made) texture.dispose();
      setTextures(new Map());
    };
    // key stands for urls: a new array with the same photos must not reload them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return textures;
}

function ImagePanel({ index, texture }: { index: number; texture: Texture }) {
  return (
    <mesh>
      <cylinderGeometry args={panelArgs(index)} />
      <meshBasicMaterial map={texture} side={BackSide} toneMapped={false} />
    </mesh>
  );
}

function PlaceholderPanel({ index }: { index: number }) {
  return (
    <mesh>
      <cylinderGeometry args={panelArgs(index)} />
      <meshBasicMaterial color={PLACEHOLDER} side={BackSide} />
    </mesh>
  );
}

function Ring({ urls, spin }: { urls: (string | null)[]; spin: boolean }) {
  const ring = useRef<Group>(null);
  const textures = usePhotoTextures(urls);

  useFrame((_, delta) => {
    if (spin && ring.current) ring.current.rotation.y += delta * SPEED;
  });

  return (
    <group ref={ring}>
      {Array.from({ length: SLOTS }, (_, index) => {
        const url = urls[index % urls.length] ?? null;
        const texture = url ? textures.get(url) : undefined;
        return texture ? (
          <ImagePanel key={index} index={index} texture={texture} />
        ) : (
          <PlaceholderPanel key={index} index={index} />
        );
      })}
    </group>
  );
}

type CurvedCarouselProps = {
  urls: (string | null)[];
  label: string;
};

export function CurvedCarousel({ urls, label }: CurvedCarouselProps) {
  // This component only runs in the browser (ssr: false), so window is safe here.
  const [spin] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // Without a graphics card the processor draws every frame: one pixel per screen pixel and no edge smoothing.
  const [lite] = useState(isSoftwareRendering);

  // Draw only while the ring is on screen.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  if (urls.length === 0) return null;

  return (
    <div ref={wrapRef} className="h-full w-full">
      <Canvas
        aria-label={label}
        role="img"
        frameloop={onScreen ? "always" : "never"}
        camera={{ position: [0, 0, 0], fov: 36 }}
        dpr={lite ? 1 : [1, 1.5]}
        gl={{ antialias: !lite }}
        className="h-full w-full"
      >
        <Ring urls={urls} spin={spin} />
      </Canvas>
    </div>
  );
}