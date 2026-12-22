import { pageMetadata } from "@/lib/seo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CollageCta } from "@/components/sections/how-we-create/CollageCta";
import { Gallery } from "@/components/sections/how-we-create/Gallery";
import { HwcHero } from "@/components/sections/how-we-create/HwcHero";
import { getPageSections, getSettings, section } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

// How we create (/how-we-create/). Every section's copy and media comes from the CMS.
export const metadata = pageMetadata({
  title: "How We Create",
  description: "How ARTRIUM works: a gallery of selected spaces and our creative process from first idea to build.",
  path: "/how-we-create/",
});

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
    // overflow-x-clip: the logo pieces of the collage start beyond the screen edges; without it the page would scroll
    // sideways while they wait there. (clip, not hidden: it makes no scroll box, so pinning still works.)
    <main className="flex-1 overflow-x-clip">
      <HwcHero content={section(sections, "hwc.hero")} />
      <Gallery content={section(sections, "hwc.gallery")} />
      <CollageCta content={section(sections, "hwc.collage")} cardLogo={cardLogo} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />
    </main>
  );
}
