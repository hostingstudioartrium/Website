import type { SectionData } from "@artrium/shared";
import { ArchMotif } from "@/components/media/ArchMotif";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"home.vision"> };

// Figma (1440 frame, sizes in vw = px / 14.4): a 468px band. The eyebrow and title sit at the left (93px in),
// and the body is a narrow centred column on the right, one sentence per line, over a faint arch that rises up
// behind the carousel above. Text and arch share one centre line at 72% of the width, so they also sit well on wide screens.
export function Vision({ content }: Props) {
  // One sentence per line, as in the design. The brand name is picked out in terracotta.
  const sentences = content.body.split(/(?<=[.!?])\s+/).filter(Boolean);

  return (
        <section className="relative px-6 pt-4 pb-16 lg:h-[calc(var(--u)*32.5)] lg:p-0 lg:[clip-path:inset(calc(var(--u)*-12)_0_0_0)]">
      <ArchMotif
        line="#f4e6e2"
        className="pointer-events-none absolute top-[calc(var(--u)*-7.15)] left-[72%] hidden w-[calc(var(--u)*42.8)] -translate-x-1/2 lg:block"
      />

      <div className="relative lg:absolute lg:top-[calc(var(--u)*6.53)] lg:left-[calc(var(--u)*6.46)]">
        <p className="font-body text-sm leading-none tracking-[0.2em] text-[#3d3935] uppercase lg:text-[calc(var(--u)*1.04)]">
          <Rise start="top 100%">{content.eyebrow}</Rise>
        </p>
        <h2 className="font-display mt-4 text-5xl leading-[0.98] tracking-[0.08em] uppercase lg:mt-[calc(var(--u)*0.76)] lg:text-[calc(var(--u)*3.47)]">
          {content.title.split("\n").map((line, index) => (
            <Rise key={index} delay={0.1 + index * 0.1} start="top 100%">
              {line}
            </Rise>
          ))}
        </h2>
      </div>

      <p className="font-body relative mx-auto mt-10 max-w-sm text-center text-base leading-[1.23] lg:absolute lg:top-[calc(var(--u)*5.49)] lg:left-[72%] lg:mt-0 lg:-translate-x-1/2 lg:w-[calc(var(--u)*21.6)] lg:max-w-none lg:text-[calc(var(--u)*1.3)]">
          {sentences.map((sentence, index) => (
          <Rise key={index} delay={0.2 + index * 0.08} start="top 100%">
            {sentence.split(/(ARTRIUM)/).map((part, partIndex) =>
              part === "ARTRIUM" ? (
                <span key={partIndex} className="text-terracotta">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </Rise>
        ))}
      </p>
    </section>
  );
}
