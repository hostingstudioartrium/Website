"use client";

import dynamic from "next/dynamic";
import {  useStartWhenQuiet } from "@/components/three/useStartWhenQuiet";

const CurvedCarousel = dynamic(() => import("@/components/three/CurvedCarousel").then((module)=> module.CurvedCarousel), {
    ssr: false,
    loading: () => <div className="h-full w-full" aria-hidden="true" />,
});

type CurvedCarouselFrameProps = {
    urls: (string | null)[];
    label: string;
    className?: string;
}

export function CurvedCarouselFrame({urls, label, className}: CurvedCarouselFrameProps){
    const start = useStartWhenQuiet(); // after the page change, so starting the 3D scene does not freeze it
    return (
        <div className={className}>
            {start && <CurvedCarousel urls={urls} label={label} />}
        </div>
    )
}