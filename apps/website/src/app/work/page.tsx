import { SiteFooter } from "@/components/layout/SiteFooter";
import { StatementBand } from "@/components/sections/StatementBand";
import { WorkArch } from "@/components/sections/work/WorkArch";
import { WorkGallery } from "@/components/sections/work/WorkGallery";
import { WorkHero } from "@/components/sections/work/WorkHero";
import { getPageSections, getPublishedProjects, getSettings, section } from "@/lib/content";

// Our work (/work/). Sections come from the CMS; the project gallery comes from the Projects collection.
export default async function WorkPage() {
  const [sections, footer, settings, projects] = await Promise.all([
    getPageSections("work"),
    getPageSections("global"),
    getSettings(),
    getPublishedProjects(),
  ]);

  const statement = section(sections, "work.statement");

  return (
    <main className="flex-1">
      <WorkHero content={section(sections, "work.hero")} />
      <WorkGallery projects={projects} />
      <WorkArch content={section(sections, "work.arch")} />
      <StatementBand title={statement.title} subtitle={statement.subtitle} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} />
    </main>
  );
}
