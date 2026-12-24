"use client";

import { useState } from "react";
import { Lightbox } from "@/components/media/Lightbox";
import { MediaFrame } from "@/components/media/MediaFrame";
import type { Project } from "@/lib/content";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { RiseImage } from "@/components/animations/RiseImage";

const PER_PAGE = 12;

// How a page's 12 images are laid out: rows of tiles, which of the 12 each row shows, the tile widths (different per
// row, so the grid does not look like a table), each row's share of the height, and how fast it rolls to the next page.
type Row = { slots: readonly number[]; columns: string; height: string; speed: string };

// Phones and upright tablets: 4 rows of 3.
const PHONE_ROWS: readonly Row[] = [
  { slots: [0, 1, 2], columns: "grid-cols-[3fr_2fr_2.5fr]", height: "flex-[24]", speed: "duration-700 delay-0" },
  { slots: [3, 4, 5], columns: "grid-cols-[2fr_3fr_2fr]", height: "flex-[28]", speed: "duration-[1100ms] delay-150" },
  { slots: [6, 7, 8], columns: "grid-cols-[2.5fr_2fr_3fr]", height: "flex-[22]", speed: "duration-[900ms] delay-75" },
  { slots: [9, 10, 11], columns: "grid-cols-[2fr_2.5fr_2fr]", height: "flex-[26]", speed: "duration-[1300ms] delay-200" },
];

// Desktop: 3 rows of 4.
const DESKTOP_ROWS: readonly Row[] = [
  { slots: [0, 1, 2, 3], columns: "grid-cols-[30fr_22fr_26fr_22fr]", height: "flex-[24]", speed: "duration-700 delay-0" },
  { slots: [4, 5, 6, 7], columns: "grid-cols-[22fr_30fr_20fr_28fr]", height: "flex-[28]", speed: "duration-[1100ms] delay-150" },
  { slots: [8, 9, 10, 11], columns: "grid-cols-[26fr_24fr_30fr_20fr]", height: "flex-[26]", speed: "duration-[900ms] delay-75" },
];

// Splits the projects into pages of 12. Works for any number of projects: a short last page (or fewer than 12
// projects in all) is filled with images from the start, so every page keeps the full layout and never shows a gap.
function toPages(projects: Project[]): Project[][] {
  const count = Math.ceil(projects.length / PER_PAGE);
  return Array.from({ length: count }, (_, page) =>
    Array.from(
      { length: PER_PAGE },
      (_, slot) => projects[(page * PER_PAGE + slot) % projects.length],
    ).filter((project): project is Project => project !== undefined),
  );
}

type Props = { projects: Project[]; cardLogo?: string | null };

export function WorkGallery({ projects, cardLogo }: Props) {
  const [page, setPage] = useState(0);
  const [opened, setOpened] = useState<{
    project: Project;
    origin: HTMLElement;
  } | null>(null);

  // Only projects with an image: one without would show as an empty placeholder tile with just its name.
  const withImages = projects.filter((project) => project.imageKey);
  const pages = toPages(withImages);
  const current = Math.min(page, Math.max(pages.length - 1, 0));

  // Next wraps from the last page back to the first.
  const goNext = () => setPage((current + 1) % pages.length);

  // One set of rows: each row is a strip of every page side by side, moved by whole widths to change the page.
  const renderRows = (rows: readonly Row[], className: string) => (
    <div className={cn("min-h-0 flex-1 flex-col gap-1.5 lg:gap-3", className)}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className={cn("min-h-0 overflow-hidden", row.height)}>
          {/* The strip: this row of every page, side by side. Moving it by whole widths changes the page.
              Each row has its own speed and delay, so the rows roll one after another. */}
          <div
            className={cn(
              "flex h-full motion-safe:transition-transform motion-safe:ease-[cubic-bezier(0.65,0,0.35,1)]",
              row.speed,
            )}
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {pages.map((items, pageIndex) => (
              // Pages out of view are inert: no clicking or tabbing into them.
              <div
                key={pageIndex}
                inert={pageIndex !== current}
                className={cn("grid h-full w-full shrink-0 grid-rows-1 gap-1.5 lg:gap-3", row.columns)}
              >
                {row.slots.map((slot, position) => {
                  const project = items[slot];
                  if (!project) return <div key={slot} />;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={(event) => setOpened({ project, origin: event.currentTarget })}
                      aria-label={`Open ${project.title}`}
                      className="group relative h-full min-h-0 cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                    >
                      {/* Rises from below when the row comes into view: rows one after another, and within a
                          row left to right. Slight zoom on hover; no caption. fromPlace: the gallery is exactly one screen. */}
                      <RiseImage fromPlace delay={rowIndex * 0.15 + position * 0.08} className="h-full w-full">
                        <MediaFrame
                          image={project.imageKey}
                          label={project.title}
                          tone="warm"
                          className="h-full w-full rounded-none motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-[1.03]"
                        />
                      </RiseImage>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    // Exactly one screen below the header on every screen, so all 12 images and the numbers fit.
    <section className="flex h-[calc(100svh-var(--header-h))] min-h-[24rem] w-full flex-col px-4 py-6 lg:px-10">
      {withImages.length === 0 ? (
        <p className="text-center text-sm text-muted">
          Projects will appear here once they are published.
        </p>
      ) : (
        <>
          {/* Takes all the height above the numbers; the rows share it by their flex numbers. Phones draw
              PHONE_ROWS, desktop draws DESKTOP_ROWS (the other set is hidden). */}
          {renderRows(PHONE_ROWS, "flex lg:hidden")}
          {renderRows(DESKTOP_ROWS, "hidden lg:flex")}

          {/* Pagination: 01 02 03 … → */}
          {pages.length > 1 && (
            <nav
              aria-label="Gallery pages"
              className="mt-4 flex shrink-0 items-center justify-center gap-4 text-sm tracking-[0.15em] lg:mt-6"
            >
              {pages.map((_, pageIndex) => {
                const active = pageIndex === current;
                return (
                  <button
                    key={pageIndex}
                    type="button"
                    onClick={() => setPage(pageIndex)}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Page ${pageIndex + 1}`}
                    className={cn(
                      "pb-0.5 transition-colors hover:text-terracotta",
                      active
                        ? "border-b border-terracotta text-terracotta"
                        : "border-b border-transparent text-muted",
                    )}
                  >
                    {String(pageIndex + 1).padStart(2, "0")}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={goNext}
                aria-label="Next page"
                className="ml-2 text-terracotta transition-transform hover:translate-x-1"
              >
                <svg
                  aria-hidden="true"
                  width="40"
                  height="12"
                  viewBox="0 0 40 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                >
                  <path d="M0 6h38M33 1l5 5-5 5" />
                </svg>
              </button>
            </nav>
          )}
        </>
      )}

      <Lightbox
        src={mediaUrl(opened?.project.imageKey)}
        alt={opened?.project.title ?? ""}
        origin={opened?.origin}
        backLogo={cardLogo}
        onClose={() => setOpened(null)}
      />
    </section>
  );
}
