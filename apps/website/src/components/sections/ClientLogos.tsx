import type { CSSProperties } from "react";
import type { SectionData } from "@artrium/shared";
import { mediaUrl } from "@/lib/media";

type Props = { clients: SectionData<"home.hero">["clients"] };

const MIN_ITEMS = 40; // enough to fill a very wide screen, even with one small logo
const SECONDS_PER_ITEM = 5.7; // the same speed for any number of logos

// The moving row of client logos. The track holds two identical halves and slides by exactly one half, then starts
// again (logo-marquee in globals.css). Each half is wider than the screen, so there is never a gap.
// max-w-none on the logos matters: with the default max-width: 100% the row counts their width as zero and they overlap.
export function ClientLogos({ clients }: Props) {
  const items = clients.map((client) => ({ name: client.name, logo: mediaUrl(client.logo) }));
  // Clients without a logo are left out. Only when no logo is uploaded at all, the names are shown instead.
  const withLogo = items.filter((item) => item.logo);
  const shown = withLogo.length > 0 ? withLogo : items.filter((item) => item.name.trim());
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
            return item.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={index}
                src={item.logo}
                alt={repeated ? "" : item.name}
                className="h-10 w-auto max-w-none shrink-0 object-contain lg:h-[calc(var(--u)*3.3)]"
              />
            ) : (
              <span
                key={index}
                aria-hidden={repeated || undefined}
                className="font-body shrink-0 text-sm tracking-[0.25em] whitespace-nowrap text-white/60 uppercase lg:text-[calc(var(--u)*1)]"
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
