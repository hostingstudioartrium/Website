import { clsx } from "clsx";
import type { SectionData } from "@artrium/shared";
import { CountUp } from "@/components/animations/CountUp";
import { RevealGroup } from "@/components/animations/RevealGroup";
import { photoUrl } from "@/lib/gallery";

type Props = { content: SectionData<"home.stats"> };

// Everything stands on the centre line: eyebrow, heading and text, then one square per statistic in a row (two per row
// on phones). Behind it the photo from the admin, darkened so white text is easy to read. Without a photo the
// section is white with dark text. On scroll the text rises in line by line, then the squares one after another while
// their numbers count up.
export function Stats({ content }: Props) {
  // The other eyebrows are plain words; older saved text has square brackets around it.
  const eyebrow = content.eyebrow.replace(/^\s*\[\s*|\s*\]\s*$/g, "");
  // backgroundImage is missing when the API is older than this website, for a moment after a deploy.
  const photo = photoUrl(content.backgroundImage ?? null);

  return (
    <section className={clsx("relative overflow-hidden px-6 py-16 text-center lg:py-[calc(var(--u)*5.5)]", photo ? "bg-ink text-white" : "bg-white")}>
      {photo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-ink/65" />
        </>
      )}
      <div className="relative">
        <RevealGroup>
          <p data-reveal className={clsx("font-body text-[0.9375rem] leading-none tracking-[0.2em] uppercase lg:text-[calc(var(--u)*1.2)]", photo ? "text-white/85" : "text-[#3d3935]")}>
            {eyebrow}
          </p>
          <h2 className="font-display mt-4 text-4xl leading-[1.02] tracking-[0.08em] uppercase lg:mt-[calc(var(--u)*1.2)] lg:text-[calc(var(--u)*4.1)]">
            {content.heading.split("\n").map((line, index) => (
              <span key={index} data-reveal className="block">
                {line}
              </span>
            ))}
          </h2>
          <p
            data-reveal
            className={clsx(
              "font-body mx-auto mt-6 max-w-xl text-[0.8125rem] leading-[1.6] tracking-[0.12em] uppercase lg:mt-[calc(var(--u)*1.8)] lg:max-w-[calc(var(--u)*64)] lg:text-[calc(var(--u)*1.08)]",
              photo ? "text-white/85" : "text-stone",
            )}
          >
            {content.body}
          </p>
        </RevealGroup>

        <RevealGroup stagger={0.15} distance={70}>
          <dl className="mt-10 flex flex-wrap justify-center gap-3 text-white lg:mt-[calc(var(--u)*3.4)] lg:flex-nowrap lg:gap-[calc(var(--u)*1.67)]">
            {content.stats.map((stat, index) => (
              <div
                key={index}
                data-reveal
                className="relative flex aspect-square w-[calc(50%-0.375rem)] flex-col-reverse items-center justify-center bg-terracotta px-3 lg:w-[calc(var(--u)*18.5)] lg:px-[calc(var(--u)*1.5)]"
              >
                {/* Thin inner frame. */}
                <span aria-hidden="true" className="absolute inset-1.5 border border-white/40 lg:inset-[calc(var(--u)*0.6)]" />
                {/* Room for three lines, so the numbers stay on one height whatever the length of the labels. */}
                <dt className="font-body mt-2 min-h-[3lh] text-[0.6875rem] leading-snug tracking-[0.06em] text-balance uppercase lg:mt-[calc(var(--u)*1.2)] lg:text-[calc(var(--u)*1.02)] lg:tracking-[0.12em]">
                  {stat.label}
                </dt>
                <dd
                  className={clsx(
                    "font-display leading-none lining-nums tabular-nums",
                    stat.value.length > 5 ? "text-3xl lg:text-[calc(var(--u)*3.6)]" : "text-5xl lg:text-[calc(var(--u)*5.6)]",
                  )}
                >
                  <CountUp value={stat.value} delay={index * 0.12} />
                </dd>
              </div>
            ))}
          </dl>
        </RevealGroup>
      </div>
    </section>
  );
}
