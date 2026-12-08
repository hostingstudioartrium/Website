"use client";

import dynamic from "next/dynamic";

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
    return (
        <div className={className}>
            <CurvedCarousel urls={urls} label={label} />
        </div>
    )
}