import { SiteFooter } from "@/components/layout/SiteFooter";
import { getPageSections, getSettings, section } from "@/lib/content";

/** Footer that loads its own content, for pages that do not load the global section themselves. */
export async function PageFooter() {
  const [footer, settings] = await Promise.all([getPageSections("global"), getSettings()]);
  return <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />;
}
