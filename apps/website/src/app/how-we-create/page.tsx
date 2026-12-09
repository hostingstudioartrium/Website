import { SiteFooter } from "@/components/layout/SiteFooter";
import { CollageCta } from "@/components/sections/how-we-create/CollageCta";
import { Gallery } from "@/components/sections/how-we-create/Gallery";
import { HwcHero } from "@/components/sections/how-we-create/HwcHero";
import { getPageSections, getSettings, section } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

// How we create (/how-we-create/). Every section's copy and media comes from the CMS.
export default async function HowWeCreatePage() {
  const [sections, footer, settings] = await Promise.all([
    getPageSections("how-we-create"),
    getPageSections("global"),
    getSettings(),
  ]);

  // Back of an opened photo: its own logo if uploaded, else the header logo, else the built-in one.
  const header = section(footer, "global.header");
  const cardLogo = mediaUrl(header.cardLogo) ?? mediaUrl(header.logo) ?? "/brand/artrium-logo.png";

  return (
    <main className="flex-1">
      <HwcHero content={section(sections, "hwc.hero")} />
      <Gallery content={section(sections, "hwc.gallery")} />
      <CollageCta content={section(sections, "hwc.collage")} cardLogo={cardLogo} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} />
    </main>
  );
}
