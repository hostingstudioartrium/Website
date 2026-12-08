"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type LightboxProps = {
  /** Image URL to show, or null when closed. */
  src: string | null;
  alt: string;
  onClose: () => void;
};

// Full-size image over a blurred page. Uses the native <dialog>: showModal() puts it above
// everything, keeps keyboard focus inside and closes on Esc.
export function Lightbox({ src, alt, onClose }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (src) {
      if (!dialog.open) dialog.showModal();
      // The page under the image cannot scroll while it is open.
      document.documentElement.style.overflow = "hidden";
    } else if (dialog.open) {
      dialog.close();
    }

    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [src]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // A click outside the image lands on the dialog itself (its ::backdrop): close.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className={cn(
        "m-auto max-h-none max-w-none overflow-visible bg-transparent p-0",
        "backdrop:bg-black/40 backdrop:backdrop-blur-md",
        "transition-[opacity,scale] duration-300 ease-out starting:open:scale-90 starting:open:opacity-0",
      )}
    >
      {src && (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain shadow-2xl" />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="absolute -top-4 -right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-ink shadow-lg"
          >
            ×
          </button>
        </div>
      )}
    </dialog>
  );
}