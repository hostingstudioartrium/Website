"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { SectionData } from "@artrium/shared";
import { mediaUrl } from "@/lib/media";

type Props = { clients: SectionData<"home.hero">["clients"] };

const MIN_ITEMS = 40; // enough to fill a very wide screen, even with one small logo
const SECONDS_PER_ITEM = 5.7; // the same speed for any number of logos

const HEIGHT = "h-10 lg:h-[calc(var(--u)*3.3)]";

/** What a logo file really holds: its drawing without the empty margin around it, and whether it has white parts. */
type Measured = {
  /** Width divided by height of the drawing. */
  ratio: number;
  /** Size and position of the whole file, so that only the drawing fills the box. */
  style: CSSProperties;
  /** White parts need a thin outline to be seen on the white strip. */
  outline: boolean;
};

/** Reads the logo's pixels in the browser. Null when there is nothing to change or the file cannot be read. */
async function measure(url: string): Promise<Measured | null> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  const scale = Math.min(1, 400 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);

  let left = width, top = height, right = -1, bottom = -1, drawn = 0, white = 0;
  for (let i = 0; i < width * height; i++) {
    if ((data[i * 4 + 3] ?? 0) < 40) continue; // empty
    const x = i % width, y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    drawn++;
    if (Math.min(data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0) > 235) white++;
  }
  if (drawn === 0) return null;
  const w = right - left + 1, h = bottom - top + 1;
  return {
    ratio: w / h,
    style: { width: `${(width / w) * 100}%`, height: `${(height / h) * 100}%`, left: `${(-left / w) * 100}%`, top: `${(-top / h) * 100}%` },
    outline: drawn < width * height && white / drawn > 0.05, // a file without transparency is a full box: no outline
  };
}

// The moving row of client logos. The track holds two identical halves and slides by exactly one half, then starts
// again (logo-marquee in globals.css). Each half is wider than the screen, so there is never a gap.
// max-w-none on the logos matters: with the default max-width: 100% the row counts their width as zero and they overlap.
export function ClientLogos({ clients }: Props) {
  const items = clients.map((client) => ({ name: client.name, logo: mediaUrl(client.logo) }));
  // Clients without a logo are left out. Only when no logo is uploaded at all, the names are shown instead.
  const withLogo = items.filter((item) => item.logo);
  const shown = withLogo.length > 0 ? withLogo : items.filter((item) => item.name.trim());

  const [measured, setMeasured] = useState<Record<string, Measured>>({});
  const urls = [...new Set(withLogo.map((item) => item.logo))].join("|");
  useEffect(() => {
    let cancelled = false;
    // One by one, so a slow or missing file does not hold up the others.
    for (const url of urls.split("|").filter(Boolean)) {
      measure(url).then(
        (result) => {
          if (result && !cancelled) setMeasured((known) => ({ ...known, [url]: result }));
        },
        () => {}, // the file cannot be read: the logo is shown as it is
      );
    }
    return () => {
      cancelled = true;
    };
  }, [urls]);

  if (shown.length === 0) return null;

  // Few logos: repeat the list until a half is long enough.
  const half = Array.from({ length: Math.ceil(MIN_ITEMS / shown.length) }, () => shown).flat();
  const time = `${(half.length * SECONDS_PER_ITEM).toFixed(1)}s`;

  return (
    <div className="logo-marquee-track" style={{ "--marquee-time": time } as CSSProperties}>
      {[0, 1].map((copy) => (
        <div key={copy} className="flex shrink-0 items-center gap-14 pr-14 lg:gap-[calc(var(--u)*3.9)] lg:pr-[calc(var(--u)*3.9)]">
          {half.map((item, index) => {
            const repeated = copy === 1 || index >= shown.length; // screen readers hear each client once
            const size = item.logo ? measured[item.logo] : undefined;
            if (item.logo && size) {
              return (
                <span
                  key={index}
                  className={`relative block shrink-0 overflow-hidden ${HEIGHT} ${size.outline ? "[filter:drop-shadow(0_0_1px_rgba(0,0,0,0.7))]" : ""}`}
                  style={{ aspectRatio: size.ratio }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.logo} alt={repeated ? "" : item.name} className="absolute max-w-none" style={size.style} />
                </span>
              );
            }
            return item.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={index}
                src={item.logo}
                alt={repeated ? "" : item.name}
                className={`w-auto max-w-none shrink-0 object-contain ${HEIGHT}`}
              />
            ) : (
              <span
                key={index}
                aria-hidden={repeated || undefined}
                className="font-body shrink-0 text-sm tracking-[0.25em] whitespace-nowrap text-ink/60 uppercase lg:text-[calc(var(--u)*1)]"
              >
                {item.name}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
