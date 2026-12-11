import type { SectionData } from "@artrium/shared";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"home.stats"> };

// Figma (1440 frame, sizes in vw = px / 14.4): a 370px band with a thin line below it.
// Left: eyebrow, a two-line heading (first line ink and uppercase, the rest terracotta) and the body.
// Right: three figures between thin dividers, each value above its label.
export function Stats({ content }: Props) {
  const [firstLine, ...restLines] = content.heading.split("\n");

  return (
    <section className="relative border-b border-ink/10 px-6 py-16 lg:h-[calc(var(--u)*25.7)] lg:p-0">
      <div className="lg:absolute lg:top-[calc(var(--u)*4.6)] lg:left-[calc(var(--u)*4.8)]">
        <p className="font-body text-[0.7rem] tracking-[0.2em] text-[#3d3935] uppercase lg:text-[calc(var(--u)*0.76)]">
          <Rise>{content.eyebrow}</Rise>
        </p>
        <h2 className="font-didone mt-4 text-4xl leading-none lg:mt-[calc(var(--u)*1.1)] lg:text-[calc(var(--u)*3.33)]">
          <Rise delay={0.1} className="tracking-[-0.01em] uppercase">
            {firstLine}
          </Rise>
          <Rise delay={0.2} className="text-terracotta">
            {restLines.join(" ")}
          </Rise>
        </h2>
        <p className="mt-6 max-w-xl text-base leading-[1.56] text-[#77706b] lg:mt-[calc(var(--u)*2.1)] lg:w-[calc(var(--u)*35.5)] lg:max-w-none lg:text-[calc(var(--u)*1.25)]">
          <Rise delay={0.3}>{content.body}</Rise>
        </p>
      </div>

      <dl className="mt-12 grid grid-cols-3 divide-x divide-ink/15 text-center lg:absolute lg:top-[calc(var(--u)*9.86)] lg:left-[calc(var(--u)*40.6)] lg:mt-0 lg:h-[calc(var(--u)*7.7)] lg:w-[calc(var(--u)*58.2)]">
        {content.stats.map((stat, index) => (
          <div
            key={index}
            className="flex flex-col-reverse items-center justify-center px-4"
          >
            <dt className="font-body mt-2 text-xs font-semibold tracking-[0.04em] whitespace-nowrap uppercase lg:mt-[calc(var(--u)*0.76)] lg:text-[calc(var(--u)*1.06)]">
              <Rise delay={0.4 + index * 0.12}>{stat.label}</Rise>
            </dt>
            <dd className="font-body text-3xl leading-none font-light text-terracotta tabular-nums lg:text-[calc(var(--u)*2.1)]">
              <Rise delay={0.3 + index * 0.12}>{stat.value}</Rise>
            </dd>
            <dd className="font-body text-3xl leading-none font-light text-terracotta tabular-nums lg:text-[calc(var(--u)*2.1)]">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
