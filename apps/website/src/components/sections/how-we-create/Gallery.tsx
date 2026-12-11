import type { ReactNode } from "react";
import type { SectionData } from "@artrium/shared";
import { Rise } from "@/components/animations/Rise";
import { RiseImage } from "@/components/animations/RiseImage";
import { MediaFrame } from "@/components/media/MediaFrame";

type Props = { content: SectionData<"hwc.gallery"> };
type Project = SectionData<"hwc.gallery">["projects"][number];

const tones = ["warm", "dark", "light"] as const;

// How many of the first projects form the fixed 2x2 grid. The rest roll in the third column.
const FIXED_COUNT = 4;

type CardProps = {
  project: Project;
  index: number;
  className?: string;
  duplicate?: boolean;
  /** The image and text rise into place when they scroll into view. Only for the fixed grid. */
  animate?: boolean;
};

function ProjectCard({ project, index, className, duplicate, animate }: CardProps) {
  // Only in the fixed grid: the rolling column moves on its own, so a scroll trigger there would fire at the
  // wrong moment.
  // In the 2-column grid the right-hand card starts a little after the left one, so a row comes up as a wave.
  const lag = (index % 2) * 0.15;
  const rise = (node: ReactNode, delay: number) => (animate ? <Rise delay={lag + delay}>{node}</Rise> : node);

  const image = (
    <MediaFrame
      image={project.image}
      label={project.title}
      className="aspect-[4/5] rounded-none"
      tone={tones[index % tones.length] ?? "light"}
    />
  );

  return (
    // The second copy in the rolling column exists only for the loop, so screen readers skip it.
    <article className={className} aria-hidden={duplicate || undefined}>
      {animate ? <RiseImage delay={lag}>{image}</RiseImage> : image}
      <p className="mt-3 text-[0.5rem] tracking-[0.2em] text-muted uppercase lg:mt-[calc(var(--u)*0.83)] lg:text-[calc(var(--u)*0.56)]">{rise(project.date, 0.4)}</p>
      <h3 className="mt-1 text-sm font-semibold lg:mt-[calc(var(--u)*0.28)] lg:text-[calc(var(--u)*0.97)]">{rise(project.title, 0.48)}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted lg:mt-[calc(var(--u)*0.28)] lg:text-[calc(var(--u)*0.97)]">{rise(project.caption, 0.56)}</p>
    </article>
  );
}

export function Gallery({ content }: Props) {
  const fixed = content.projects.slice(0, FIXED_COUNT);
  const rolling = content.projects.slice(FIXED_COUNT);

  return (
    // On desktop every size is in the page unit (1440px screen = the old pixel sizes), and the unit is the screen width,
    // so the gallery grows with the screen instead of stopping at 1280px.
    <section className="mx-auto max-w-7xl px-6 py-16 lg:max-w-[calc(var(--u)*88.9)] lg:px-[calc(var(--u)*2.78)] lg:py-[calc(var(--u)*4.44)] lg:[--u:1vw]">
      <h2 className="font-display text-4xl tracking-wide lg:text-[calc(var(--u)*3.33)]">
        <Rise>{content.heading}</Rise>
      </h2>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink/80 lg:mt-[calc(var(--u)*1.67)] lg:max-w-[calc(var(--u)*53.3)] lg:text-[calc(var(--u)*0.97)]">
        <Rise delay={0.2}>{content.intro}</Rise>
      </p>

      <div className="mt-16 grid gap-8 lg:mt-[calc(var(--u)*4.44)] lg:grid-cols-3 lg:gap-[calc(var(--u)*2.22)]">
        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:col-span-2 lg:gap-x-[calc(var(--u)*2.22)] lg:gap-y-[calc(var(--u)*3.89)]">
          {fixed.map((project, index) => (
            <ProjectCard key={index} project={project} index={index} animate />
          ))}
        </div>

        {rolling.length > 0 && (
          <div className="gallery-roll relative h-[40rem] lg:h-auto">
            <div
              className="gallery-roll-track absolute inset-x-0 top-0"
              style={{ animationDuration: `${rolling.length * 8}s` }}
            >
              {[...rolling, ...rolling].map((project, index) => (
                <ProjectCard
                  key={index}
                  project={project}
                  index={FIXED_COUNT + (index % rolling.length)}
                  className="pb-14"
                  duplicate={index >= rolling.length}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}