"use client";

import { Canvas } from "@react-three/fiber";
import { Bounds, Center, ContactShadows, Environment, Float, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Box3, Color, MeshStandardMaterial, Vector3, type Mesh, type Object3D } from "three";
import { isSoftwareRendering } from "@/lib/softwareRendering";

// Warm timber tone for surfaces the file gives no colour to. Models with their own materials keep them.
const TIMBER = new Color("#b98a5e");

// Colours for the house's named materials, taken from the reference photo: stone walls, wood, terracotta roof.
const MATERIAL_COLOURS: Record<string, Color> = {
  wall: new Color("#a39d94"),
  planks: new Color("#b0825a"),
  wood: new Color("#7a4a2a"),
  "wood.001": new Color("#c0744e"),
};

// Every model is scaled so its largest side is this many units, so lights and shadows fit any file.
const SIZE = 4;

function Model({ url }: { url: string }) {
  const gltf = useGLTF(url);

  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const size = new Box3().setFromObject(clone).getSize(new Vector3());
    clone.scale.setScalar(SIZE / Math.max(size.x, size.y, size.z, 0.0001));
    return clone;
  }, [gltf.scene]);

  useEffect(() => {
    const created: MeshStandardMaterial[] = [];
    scene.traverse((object: Object3D) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const material = mesh.material as MeshStandardMaterial;
      // A material with no texture comes out flat grey. Give it a matte painted colour instead.
      if (material && !material.map) {
        const replacement = new MeshStandardMaterial({
          color: MATERIAL_COLOURS[material.name] ?? TIMBER,
          roughness: 0.72,
          metalness: 0,
          envMapIntensity: 0.8,
        });
        created.push(replacement);
        mesh.material = replacement;
      }
    });
    return () => created.forEach((material) => material.dispose());
  }, [scene]);

  return <primitive object={scene} />;
}

type ModelViewerProps = {
  url: string;
  label: string;
  /** Called once the model has loaded and is in the scene. */
  onLoaded?: () => void;
};

/** Sits inside the Suspense with the model: its effect runs only once everything there has loaded. */
function Loaded({ onLoaded }: { onLoaded?: () => void }) {
  useEffect(() => {
    onLoaded?.();
  }, [onLoaded]);
  return null;
}

// Interactive 3D model on a see-through canvas: warm sun with soft shadows, a soft studio environment for
// reflections (built in code, no file to download), a shadow on the ground and a gentle float.
// Drag to turn it; it turns slowly by itself. It renders only while it is on screen.
// Without a graphics card every 3D frame is drawn on the processor and the whole page stutters, so there it is drawn
// only when something changes: the model stands still (no float, no turning by itself) until it is dragged, the
// ground shadow is drawn once, and there are no sun shadows or edge smoothing.
export function ModelViewer({ url, label, onLoaded }: ModelViewerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  // This component only runs in the browser (ssr: false), so the check is safe here.
  const [lite] = useState(isSoftwareRendering);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="h-full w-full">
      <Canvas
        aria-label={label}
        role="img"
        shadows={!lite}
        frameloop={!onScreen ? "never" : lite ? "demand" : "always"}
        camera={{ position: [5, 3.2, 7], fov: 35 }}
        dpr={lite ? 1 : [1, 1.5]}
        gl={{ alpha: true, antialias: !lite }}
        className="h-full w-full"
      >
        <hemisphereLight args={["#fff4e6", "#b08a6a", 0.55]} />
        <directionalLight
          castShadow
          position={[5, 8, 4]}
          intensity={2.4}
          color="#ffe1c2"
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <directionalLight position={[-6, 3, -4]} intensity={0.45} color="#cfe0ff" />

        <Environment resolution={256} environmentIntensity={0.7}>
          <Lightformer form="rect" intensity={2.5} color="#fff1df" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#ffd8b0" position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={0.8} color="#dfe8ff" position={[-6, 2, -2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        </Environment>

        <Suspense fallback={null}>
          <Bounds fit clip observe margin={1.15}>
            <Float speed={lite ? 0 : 1.2} rotationIntensity={0} floatIntensity={lite ? 0 : 0.35} floatingRange={[0, 0.12]}>
              <Center top>
                <Model url={url} />
              </Center>
            </Float>
          </Bounds>
          <ContactShadows position={[0, -0.01, 0]} scale={10} blur={2.4} far={4} opacity={0.45} color="#5a3a22" resolution={512} frames={1} />
         <Loaded onLoaded={onLoaded} />
        </Suspense>

        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={false}
          enableDamping
          autoRotate={!lite}
          autoRotateSpeed={0.6}
          minPolarAngle={Math.PI / 3.2}
          maxPolarAngle={Math.PI / 2.25}
        />
      </Canvas>
    </div>
  );
}
