"use client";

import { useState } from "react";
import { Lightbox } from "@/components/media/Lightbox";
import { MediaFrame } from "@/components/media/MediaFrame";
import type { Project } from "@/lib/content";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { RiseImage } from "@/components/animations/RiseImage";

const PER_PAGE = 12;

// The three rows of a page: which 4 of the page's 12 images each row shows, the column widths
// (different per row, so the grid does not look like a table), the row height, and how fast
// the row rolls to the next page. Phones show each row as 2 x 2.
const ROWS = [
  {
    slots: [0, 1, 2, 3],
    columns: "lg:grid-cols-[30fr_22fr_26fr_22fr]",
    height: "h-[34rem] lg:h-auto lg:min-h-0 lg:flex-[24]",
    speed: "duration-700 delay-0",
  },
  {
    slots: [4, 5, 6, 7],
    columns: "lg:grid-cols-[22fr_30fr_20fr_28fr]",
    height: "h-[34rem] lg:h-auto lg:min-h-0 lg:flex-[28]",
    speed: "duration-[1100ms] delay-150",
  },
  {
    slots: [8, 9, 10, 11],
    columns: "lg:grid-cols-[26fr_24fr_30fr_20fr]",
    height: "h-[34rem] lg:h-auto lg:min-h-0 lg:flex-[26]",
    speed: "duration-[900ms] delay-75",
  },
] as const;

// Splits the projects into pages of 12. A short last page is filled with images from the start,
// so every page keeps the full layout.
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

  const pages = toPages(projects);
  const current = Math.min(page, Math.max(pages.length - 1, 0));

  // Next wraps from the last page back to the first.
  const goNext = () => setPage((current + 1) % pages.length);

  return (
    // Desktop: exactly one screen below the header (about 6rem), so all 12 images and the numbers fit.
    <section className="mx-auto flex w-full max-w-[110rem] flex-col px-4 py-6 lg:h-[calc(100svh-6rem)] lg:min-h-[36rem] lg:px-10">
      {projects.length === 0 ? (
        <p className="text-center text-sm text-muted">
          Projects will appear here once they are published.
        </p>
      ) : (
        <>
          {/* Takes all the height above the numbers; the rows share it 24 : 28 : 26. */}
          <div className="flex flex-col gap-3 lg:min-h-0 lg:flex-1">
            {ROWS.map((row, rowIndex) => (
              <div key={rowIndex} className={cn("overflow-hidden", row.height)}>
                {/* The strip: this row of every page, side by side. Moving it by whole widths changes the page. */}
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
                      className={cn(
                        "grid h-full w-full shrink-0 grid-cols-2 grid-rows-2 gap-3 lg:grid-rows-1",
                        row.columns,
                      )}
                    >
                      {row.slots.map((slot, position) => {
                        const project = items[slot];
                        if (!project) return <div key={slot} />;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={!project.imageKey}
                            onClick={(event) =>
                              setOpened({
                                project,
                                origin: event.currentTarget,
                              })
                            }
                            aria-label={`Open ${project.title}`}
                            className="group relative h-full cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                          >
                            {/* Rises from below when the row comes into view: rows one after another, and within a
                                row left to right. Slight zoom on hover; no caption. */}
                            <RiseImage
                              delay={rowIndex * 0.15 + position * 0.08}
                              className="h-full w-full"
                            >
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

          {/* Pagination: 01 02 03 … → */}
          {pages.length > 1 && (
            <nav
              aria-label="Gallery pages"
              className="mt-6 flex shrink-0 items-center justify-center gap-4 text-sm tracking-[0.15em]"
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
