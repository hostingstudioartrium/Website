import type { SectionData, SettingsData } from "@artrium/shared";
import { EmailLink } from "@/components/sections/contact/EmailLink";

type Props = {
  content: SectionData<"contact.cards">;
  settings: SettingsData;
};

// Email, phone and address come from the Settings collection. The social card text is fixed for now.
export function ContactInfoCards({ content, settings }: Props) {
  const values = [
    { value: settings.studioEmail, href: undefined, email: true },
    { value: settings.studioPhone, href: `tel:${settings.studioPhone.replace(/\s/g, "")}` },
    { value: settings.studioAddress, href: undefined },
    { value: "Instagram, LinkedIn, Facebook", href: undefined },
  ];

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {content.cards.map((card, index) => {
          const contact = values[index];
          return (
            <article key={index} className="flex flex-col rounded-xl bg-white p-6 shadow-sm">
              <p className="text-[0.5rem] tracking-[0.25em] text-terracotta uppercase">{card.kicker}</p>
              <h3 className="mt-3 text-sm font-semibold">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
              <div className="mt-auto pt-6">
                {contact?.email ? (
                  <EmailLink email={contact.value} className="text-sm break-words hover:text-terracotta" />
                ) : contact?.href ? (
                  <a href={contact.href} className="text-sm break-words hover:text-terracotta">
                    {contact.value}
                  </a>
                ) : (
                  <p className="text-sm break-words whitespace-pre-line">{contact?.value}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

