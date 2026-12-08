import type { SectionData } from "@artrium/shared";

type Props = { content: SectionData<"contact.banner"> };

export function ContactBanner({ content }: Props) {
  return (
    <section className="relative overflow-hidden bg-sand px-6 pt-32 pb-16 text-center lg:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute top-6 left-1/2 h-56 w-56 -translate-x-1/2 rounded-t-full border border-terracotta/25" />
      <div className="relative">
        <h1 className="font-display mx-auto max-w-2xl text-2xl leading-relaxed tracking-[0.2em] whitespace-pre-line uppercase lg:text-3xl">
          {content.heading}
        </h1>
        <p className="mt-6 text-sm italic text-muted">{content.note}</p>
      </div>
    </section>
  );
}

