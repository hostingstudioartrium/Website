import { clsx } from "clsx";
import type { SectionData } from "@artrium/shared";
import { CountUp } from "@/components/animations/CountUp";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"home.stats"> };

// Same type and colours as "Our vision" and "A different way": on the left a small eyebrow, a light Cormorant heading in
// spaced capitals and a small capital text; on the right one arch per statistic, the arch of the logo, side by side
// on a thin ground line like an arcade. The numbers count up when they come into view (CountUp). The arches share the width, so three or four statistics both fill the row.
export function Stats({ content }: Props) {
  // The other eyebrows are plain words; older saved text has square brackets around it.
  const eyebrow = content.eyebrow.replace(/^\s*\[\s*|\s*\]\s*$/g, "");
  const { stats } = content;

  return (
    <section className="bg-white px-6 py-16 lg:flex lg:items-center lg:justify-between lg:px-[calc(var(--u)*6.46)] lg:py-[calc(var(--u)*6.5)]">
      <div className="lg:w-[calc(var(--u)*39)]">
        <p className="font-body text-sm leading-none tracking-[0.2em] text-[#3d3935] uppercase lg:text-[calc(var(--u)*1.04)]">
          <Rise>{eyebrow}</Rise>
        </p>
        <h2 className="font-display mt-4 text-4xl leading-[0.98] tracking-[0.08em] uppercase lg:mt-[calc(var(--u)*1.2)] lg:text-[calc(var(--u)*3.47)]">
          {content.heading.split("\n").map((line, index) => (
            <Rise key={index} delay={0.1 + index * 0.1}>
              {line}
            </Rise>
          ))}
        </h2>
        <p className="font-body mt-6 max-w-xl text-[0.6875rem] leading-[1.6] tracking-[0.12em] text-stone uppercase lg:mt-[calc(var(--u)*2.4)] lg:max-w-[calc(var(--u)*33)] lg:text-[calc(var(--u)*0.9)]">
          <Rise delay={0.3}>{content.body}</Rise>
        </p>
      </div>

      <dl
        className={clsx(
          "mt-12 grid gap-x-3 gap-y-8 text-center lg:mt-0 lg:flex lg:w-[calc(var(--u)*46)] lg:gap-[calc(var(--u)*1.2)] lg:border-b lg:border-terracotta/50",
          stats.length === 3 ? "grid-cols-3" : "grid-cols-2",
        )}
      >
        {stats.map((stat, index) => (
          <div
            key={index}
            className="relative flex min-h-56 min-w-0 flex-col-reverse items-center justify-end rounded-t-full border-b border-terracotta/50 bg-terracotta px-4 pt-14 pb-6 text-white lg:min-h-[calc(var(--u)*23)] lg:flex-1 lg:border-b-0 lg:px-[calc(var(--u)*0.8)] lg:pt-[calc(var(--u)*7.4)] lg:pb-[calc(var(--u)*1.8)]"
          >
            {/* The inner line of the arch, open at the ground, as in the logo. */}
            <span aria-hidden="true" className="absolute inset-x-1.5 top-1.5 bottom-0 rounded-t-full border border-b-0 border-white/40 lg:inset-x-[calc(var(--u)*0.6)] lg:top-[calc(var(--u)*0.6)]" />
            <dt className="font-body mt-3 text-[0.6rem] leading-snug tracking-[0.12em] uppercase lg:mt-[calc(var(--u)*1.3)] lg:text-[calc(var(--u)*0.9)] lg:tracking-[0.15em]">
              {stat.label}
            </dt>
            <dd
              className={clsx(
                "font-display leading-none lining-nums tabular-nums",
                // Smaller for long values, and a little smaller when four arches share the row.
                stat.value.length > 5
                  ? "text-2xl lg:text-[calc(var(--u)*2.2)]"
                  : stats.length > 3
                    ? "text-4xl lg:text-[calc(var(--u)*3.7)]"
                    : "text-4xl lg:text-[calc(var(--u)*4.6)]",
              )}
            >
              <CountUp value={stat.value} delay={index * 0.12} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
