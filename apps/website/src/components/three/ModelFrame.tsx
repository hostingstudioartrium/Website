"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useStartWhenQuiet } from "@/components/three/useStartWhenQuiet";
import { ModelErrorBoundary } from "@/components/three/ModelErrorBoundary";

// The viewer needs the browser (WebGL), so it is loaded only on the client and never during the static build.
const ModelViewer = dynamic(() => import("@/components/three/ModelViewer").then((module) => module.ModelViewer), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden="true" />,
});

type ModelFrameProps = {
  url: string;
  label: string;
  className?: string;
};

export function ModelFrame({ url, label, className }: ModelFrameProps) {
  // The scene starts after the page change (see useStartWhenQuiet), and the model fades in once it has loaded.
  const start = useStartWhenQuiet();
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={className}>
      <div className={`h-full w-full transition-opacity duration-1000 ease-out ${loaded ? "opacity-100" : "opacity-0"}`}>
        {start && (
          // If the model cannot load, the frame stays empty and the rest of the page still works.
          <ModelErrorBoundary fallback={null}>
            <ModelViewer url={url} label={label} onLoaded={() => setLoaded(true)} />
          </ModelErrorBoundary>
        )}
      </div>
    </div>
  );
}