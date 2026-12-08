import { SiteFooter } from "@/components/layout/SiteFooter";
import { CollageCta } from "@/components/sections/how-we-create/CollageCta";
import { Gallery } from "@/components/sections/how-we-create/Gallery";
import { HwcHero } from "@/components/sections/how-we-create/HwcHero";
import { getPageSections, getSettings, section } from "@/lib/content";

// How we create (/how-we-create/). Every section's copy and media comes from the CMS.
export default async function HowWeCreatePage() {
  const [sections, footer, settings] = await Promise.all([
    getPageSections("how-we-create"),
    getPageSections("global"),
    getSettings(),
  ]);

  return (
    <main className="flex-1">
      <HwcHero content={section(sections, "hwc.hero")} />
      <Gallery content={section(sections, "hwc.gallery")} />
      <CollageCta content={section(sections, "hwc.collage")} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} />
    </main>
  );
}
