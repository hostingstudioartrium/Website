"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BackSide, RepeatWrapping, SRGBColorSpace, type Group } from "three";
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

function ImagePanel({ index, url }: { index: number; url: string }) {
  const source = useTexture(url);

  // Clone before changing: the cached texture is shared by every slot showing this image.
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.wrapS = RepeatWrapping;
    copy.repeat.x = -1; // seen from inside the ring the image is mirrored; flip it back
    copy.needsUpdate = true;
    return copy;
  }, [source]);

  useEffect(() => () => texture.dispose(), [texture]);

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

// A photo that cannot be loaded shows a plain panel. Without this, one missing photo takes the whole page down.
class PhotoBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Ring({ urls, spin }: { urls: (string | null)[]; spin: boolean }) {
  const ring = useRef<Group>(null);

  useFrame((_, delta) => {
    if (spin && ring.current) ring.current.rotation.y += delta * SPEED;
  });

  return (
    <group ref={ring}>
      {Array.from({ length: SLOTS }, (_, index) => {
        const url = urls[index % urls.length] ?? null;
        const plain = <PlaceholderPanel index={index} />;
        return (
          <PhotoBoundary key={`${index}-${url}`} fallback={plain}>
            {url ? (
              <Suspense fallback={plain}>
                <ImagePanel index={index} url={url} />
              </Suspense>
            ) : (
              plain
            )}
          </PhotoBoundary>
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