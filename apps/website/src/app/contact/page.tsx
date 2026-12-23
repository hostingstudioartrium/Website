import { pageMetadata } from "@/lib/seo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StatementBand } from "@/components/sections/StatementBand";
import { ContactBanner } from "@/components/sections/contact/ContactBanner";
import { ContactForm } from "@/components/sections/contact/ContactForm";
import { ContactInfoCards } from "@/components/sections/contact/ContactInfoCards";
import { StudioVisit } from "@/components/sections/contact/StudioVisit";
import { getPageSections, getSettings, section } from "@/lib/content";

// Contact (/contact/). Sections come from the CMS; contact details come from Settings.
export const metadata = pageMetadata({
  title: "Contact",
  description: "Contact ARTRIUM to discuss an architecture, spatial design or experiential project.",
  path: "/contact/",
});

export default async function ContactPage() {
  const [sections, footer, settings] = await Promise.all([
    getPageSections("contact"),
    getPageSections("global"),
    getSettings(),
  ]);

  const statement = section(sections, "contact.statement");

  return (
    <main className="flex-1">
      <ContactBanner content={section(sections, "contact.banner")} />
      <ContactForm content={section(sections, "contact.form")} studioEmail={settings.studioEmail} />
      <ContactInfoCards content={section(sections, "contact.cards")} settings={settings} />
      <StudioVisit content={section(sections, "contact.visit")} settings={settings} />
      <StatementBand title={statement.title} subtitle={statement.subtitle} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />
    </main>
  );
}
