import type { SectionData } from "@artrium/shared";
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
};

function ProjectCard({ project, index, className, duplicate }: CardProps) {
  return (
    // The second copy in the rolling column exists only for the loop, so screen readers skip it.
    <article className={className} aria-hidden={duplicate || undefined}>
      <MediaFrame
        image={project.image}
        label={project.title}
        className="aspect-[4/5] rounded-none"
        tone={tones[index % tones.length] ?? "light"}
      />
      <p className="mt-3 text-[0.5rem] tracking-[0.2em] text-muted uppercase">{project.date}</p>
      <h3 className="mt-1 text-sm font-semibold">{project.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{project.caption}</p>
    </article>
  );
}

export function Gallery({ content }: Props) {
  const fixed = content.projects.slice(0, FIXED_COUNT);
  const rolling = content.projects.slice(FIXED_COUNT);

  return (
    <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
      <h2 className="font-display text-4xl tracking-wide lg:text-5xl">{content.heading}</h2>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink/80">{content.intro}</p>

      <div className="mt-16 grid gap-8 lg:grid-cols-3">
        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:col-span-2">
          {fixed.map((project, index) => (
            <ProjectCard key={index} project={project} index={index} />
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