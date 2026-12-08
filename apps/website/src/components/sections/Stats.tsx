import type { SectionData } from "@artrium/shared";

type Props = { content: SectionData<"home.stats"> };

// Figma (1440 frame, sizes in vw = px / 14.4): a 370px band with a thin line below it.
// Left: eyebrow, a two-line heading (first line ink and uppercase, the rest terracotta) and the body.
// Right: three figures between thin dividers, each value above its label.
export function Stats({ content }: Props) {
  const [firstLine, ...restLines] = content.heading.split("\n");

  return (
    <section className="relative border-b border-ink/10 px-6 py-16 lg:h-[25.7vw] lg:p-0">
      <div className="lg:absolute lg:top-[4.6vw] lg:left-[4.8vw]">
        <p className="font-body text-[0.7rem] tracking-[0.2em] text-[#3d3935] uppercase lg:text-[0.76vw]">{content.eyebrow}</p>
        <h2 className="font-didone mt-4 text-4xl leading-none lg:mt-[1.1vw] lg:text-[3.33vw]">
          <span className="block tracking-[-0.01em] uppercase">{firstLine}</span>
          <span className="block text-terracotta">{restLines.join(" ")}</span>
        </h2>
        <p className="mt-6 max-w-xl text-base leading-[1.56] text-[#77706b] lg:mt-[2.1vw] lg:w-[35.5vw] lg:max-w-none lg:text-[1.25vw]">
          {content.body}
        </p>
      </div>

      <dl className="mt-12 grid grid-cols-3 divide-x divide-ink/15 text-center lg:absolute lg:top-[9.86vw] lg:left-[40.6vw] lg:mt-0 lg:h-[7.7vw] lg:w-[58.2vw]">
        {content.stats.map((stat, index) => (
          <div key={index} className="flex flex-col-reverse items-center justify-center px-4">
            <dt className="font-body mt-2 text-xs font-semibold tracking-[0.04em] whitespace-nowrap uppercase lg:mt-[0.76vw] lg:text-[1.06vw]">
              {stat.label}
            </dt>
            <dd className="font-body text-3xl leading-none font-light text-terracotta tabular-nums lg:text-[2.1vw]">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
