"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isSoftwareRendering } from "@/lib/softwareRendering";
import { cn } from "@/lib/utils";

type LightboxProps = {
  /** Image URL to show, or null when closed. */
  src: string | null;
  alt: string;
  /** The thumbnail that was clicked: the card flies out of it and back into it. */
  origin?: HTMLElement | null;
  /** Logo printed on the back of the card; the word ARTRIUM when empty. */
  backLogo?: string | null;
  onClose: () => void;
};
const FLIGHT_MS = 1000;
const RETURN_SPEED = 1.5; // closing plays the flight backwards, this much faster

const noSubscribe = () => () => {};
const notLite = () => false;
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The card's path, from the thumbnail (`from`) to its place in the middle of the screen (`to`): it lifts out, turns
// over once in the air (showing its back half way) and lands face up. Without a thumbnail it flips in where it is.
function flightPath(from: DOMRect | null, to: DOMRect): Keyframe[] {
  // No opacity in these keyframes: animating it makes the browser flatten the card, and the paper back never shows.
  const segment = "cubic-bezier(0.45, 0, 0.55, 1)";
  if (!from || from.width === 0 || from.height === 0) {
    return [
      {
        transform:
          "translate(0px, 60px) scale(0.6, 0.6) rotateY(-180deg) rotateZ(-6deg)",
        easing: segment,
      },
      {
        transform:
          "translate(0px, 0px) scale(1, 1) rotateY(0deg) rotateZ(0deg)",
      },
    ];
  }
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const mid = (Math.max(sx, sy) + 1) / 2;
  const tilt = dx > 0 ? 7 : -7;
  return [
    {
      transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy}) rotateY(0deg) rotateZ(0deg)`,
      easing: segment,
      offset: 0,
    },
    {
      transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(${mid}, ${mid}) rotateY(180deg) rotateZ(${tilt}deg)`,
      easing: segment,
      offset: 0.5,
    },
    {
      transform:
        "translate(0px, 0px) scale(1, 1) rotateY(360deg) rotateZ(0deg)",
      offset: 1,
    },
  ];
}

// An image opened large as a printed photo: white border, rounded corners, a paper back. It flips out of the
// thumbnail into the middle of the screen over a darkened page, and flips back into the thumbnail when closed
// (close button, a click outside it, or Esc). Uses the native <dialog>: showModal() puts it above everything and
// keeps keyboard focus inside.
export function Lightbox({
  src,
  alt,
  origin,
  backLogo,
  onClose,
}: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flight = useRef<Animation | null>(null);
  const shade = useRef<Animation | null>(null);
  const closing = useRef(false);
  const hidden = useRef<HTMLElement | null>(null); // the thumbnail, hidden while its card is out
  // Blurring the page costs a lot without a graphics card: darken it only.
  // Asked only once a photo is open: the check starts the graphics card, and doing that while the page loaded froze it
  // for over a second (the pop-up is on the page, closed, from the start).
  const lite = useSyncExternalStore(
    noSubscribe,
    src ? isSoftwareRendering : notLite,
    notLite,
  );

  const showThumbnail = () => {
    if (hidden.current) hidden.current.style.visibility = "";
    hidden.current = null;
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (src) {
      closing.current = false;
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

  // Never leave the thumbnail hidden.
  useEffect(
    () => () => {
      if (hidden.current) hidden.current.style.visibility = "";
    },
    [],
  );

  // Once the image has its size, the card knows where it lands: fly it there.
  const flyIn = () => {
    const card = cardRef.current;
    const dialog = dialogRef.current;
    if (!card || !dialog || card.dataset.ready !== undefined) return;
    card.dataset.ready = "";
    if (reducedMotion()) return;

    const from =
      origin && origin.isConnected ? origin.getBoundingClientRect() : null;
    const to = card.getBoundingClientRect();
    if (origin && from && from.width > 0) {
      hidden.current = origin;
      hidden.current.style.visibility = "hidden";
    }
    flight.current = card.animate(flightPath(from, to), {
      duration: FLIGHT_MS,
      fill: "both",
    });
    shade.current = dialog.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: FLIGHT_MS * 0.6,
      fill: "both",
      pseudoElement: "::backdrop",
    });
  };

  // Plays the flight backwards into the thumbnail, then closes.
  const requestClose = () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closing.current) return;
    closing.current = true;
    const back = flight.current;
    if (!back || reducedMotion()) {
      dialog.close();
      return;
    }
    back.updatePlaybackRate(RETURN_SPEED);
    back.reverse();
    shade.current?.updatePlaybackRate(RETURN_SPEED);
    shade.current?.reverse();
    back.finished.then(
      () => dialog.close(),
      () => dialog.close(),
    );
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        // Esc: fly back first.
        event.preventDefault();
        requestClose();
      }}
      onClose={() => {
        flight.current?.cancel();
        shade.current?.cancel();
        flight.current = null;
        shade.current = null;
        showThumbnail();
        onClose();
      }}
      // A click outside the card lands on the dialog itself (its ::backdrop): close.
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className={cn(
        "m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 [perspective:2200px]",
        lite
          ? "backdrop:bg-black/55"
          : "backdrop:bg-black/40 backdrop:backdrop-blur-md",
      )}
    >
      {src && (
        <div
          ref={cardRef}
          key={src}
          className="relative opacity-0 [transform-style:preserve-3d] data-[ready]:opacity-100"
        >
          {/* Front: the photo, printed with a white border. */}
          <div className="rounded-[18px] bg-white p-3 shadow-[0_30px_80px_-10px_rgb(0_0_0/0.45)] [backface-visibility:hidden] lg:p-[14px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              onLoad={flyIn}
              onError={flyIn}
              ref={(image) => {
                if (image?.complete) requestAnimationFrame(flyIn);
              }}
              className="block max-h-[calc(86vh-28px)] max-w-[calc(92vw-28px)] rounded-[8px] object-contain ring-1 ring-black/5"
            />
          </div>
          {/* Back: plain photo paper with the studio's logo (or its name), seen half way through the flip. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center rounded-[18px] bg-[#fbf7f2] shadow-[0_30px_80px_-10px_rgb(0_0_0/0.45)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            {backLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={backLogo}
                alt=""
                className="w-1/2 max-w-[18rem] object-contain"
              />
            ) : (
              <span className="font-didone text-2xl tracking-[0.35em] text-terracotta lg:text-4xl">
                ARTRIUM
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="absolute -top-4 -right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-ink shadow-lg [backface-visibility:hidden]"
          >
            ×
          </button>
        </div>
      )}
    </dialog>
  );
}
