import { pageMetadata } from "@/lib/seo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StatementBand } from "@/components/sections/StatementBand";
import { WorkArch } from "@/components/sections/work/WorkArch";
import { WorkGallery } from "@/components/sections/work/WorkGallery";
import { WorkHero } from "@/components/sections/work/WorkHero";
import { getPageSections, getPublishedProjects, getSettings, section } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

// Our work (/work/). Sections come from the CMS; the project gallery comes from the Projects collection.
export const metadata = pageMetadata({
  title: "Our Work",
  description: "Selected projects by ARTRIUM, from exhibition stands and public spaces to immersive experiences.",
  path: "/work/",
});

export default async function WorkPage() {
  const [sections, footer, settings, projects] = await Promise.all([
    getPageSections("work"),
    getPageSections("global"),
    getSettings(),
    getPublishedProjects(),
  ]);

  const statement = section(sections, "work.statement");
  // Back of an opened photo: its own logo if uploaded, else the header logo, else the built-in one.
  const header = section(footer, "global.header");
  const cardLogo = mediaUrl(header.cardLogo) ?? mediaUrl(header.logo) ?? "/brand/artrium-logo.png";
  // The logo uploaded for the header (Global → Header in the admin), shown in the arch's dome.
  const headerLogo = mediaUrl(header.logo) ?? "/brand/artrium-logo.png";

  return (
    <main className="flex-1">
      <WorkHero content={section(sections, "work.hero")} />
      <WorkGallery projects={projects} cardLogo={cardLogo} />
      <WorkArch content={section(sections, "work.arch")} logo={headerLogo} />
      <StatementBand title={statement.title} subtitle={statement.subtitle} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />
    </main>
  );
}
