"use client";

import dynamic from "next/dynamic";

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
  return (
    <div className={className}>
      <ModelViewer url={url} label={label} />
    </div>
  );
}
