import type { SectionData } from "@artrium/shared";
import { ArchMotif } from "@/components/media/ArchMotif";
import { Rise } from "@/components/animations/Rise";

type Props = { content: SectionData<"home.vision"> };

// Figma (1440 frame, sizes in vw = px / 14.4): a 468px band. The eyebrow and title sit at the left (93px in),
// and the body is a narrow centred column on the right, one sentence per line, over a faint arch that rises up
// behind the carousel above.
export function Vision({ content }: Props) {
  // One sentence per line, as in the design. The brand name is picked out in terracotta.
  const sentences = content.body.split(/(?<=[.!?])\s+/).filter(Boolean);

  return (
        <section className="relative px-6 pt-4 pb-16 lg:h-[32.5vw] lg:p-0 lg:[clip-path:inset(-12vw_0_0_0)]">
      <ArchMotif
        line="#f4e6e2"
        background="#ffffff"
        className="pointer-events-none absolute top-[-7.15vw] left-[51.5vw] hidden w-[42.8vw] lg:block"
      />

      <div className="relative lg:absolute lg:top-[6.53vw] lg:left-[6.46vw]">
        <p className="font-body text-sm leading-none tracking-[0.2em] text-[#3d3935] uppercase lg:text-[1.04vw]">
          <Rise start="top 100%">{content.eyebrow}</Rise>
        </p>
        <h2 className="font-display mt-4 text-5xl leading-[0.98] tracking-[0.08em] uppercase lg:mt-[0.76vw] lg:text-[3.47vw]">
          {content.title.split("\n").map((line, index) => (
            <Rise key={index} delay={0.1 + index * 0.1} start="top 100%">
              {line}
            </Rise>
          ))}
        </h2>
      </div>

      <p className="font-body relative mx-auto mt-10 max-w-sm text-center text-base leading-[1.23] lg:absolute lg:top-[5.49vw] lg:left-[61.2vw] lg:mt-0 lg:w-[21.6vw] lg:max-w-none lg:text-[1.3vw]">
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
