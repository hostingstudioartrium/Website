import { SiteFooter } from "@/components/layout/SiteFooter";
import { Approach } from "@/components/sections/Approach";
import { BehindTheScenes } from "@/components/sections/BehindTheScenes";
import { ExperienceSpace } from "@/components/sections/ExperienceSpace";
import { Hero } from "@/components/sections/Hero";
import { FeaturedTrio } from "@/components/sections/FeaturedTrio";
import { Stats } from "@/components/sections/Stats";
import { Vision } from "@/components/sections/Vision";
import { getPageSections, getSettings, section } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

// Studio home (/). Every section's copy and media comes from the CMS.
export default async function Home() {
  const [sections, footer, settings] = await Promise.all([
    getPageSections("home"),
    getPageSections("global"),
    getSettings(),
  ]);

  // Back of an opened photo: its own logo if uploaded, else the header logo, else the built-in one.
  const header = section(footer, "global.header");
  const cardLogo = mediaUrl(header.cardLogo) ?? mediaUrl(header.logo) ?? "/brand/artrium-logo.png";

  return (
    <main className="flex-1 bg-white">
      <Hero content={section(sections, "home.hero")} />
      <FeaturedTrio content={section(sections, "home.trio")} />
      <Vision content={section(sections, "home.vision")} />
      <Approach content={section(sections, "home.approach")} />
      <ExperienceSpace content={section(sections, "home.experience")} />
      <BehindTheScenes content={section(sections, "home.behindScenes")} cardLogo={cardLogo} />
      <Stats content={section(sections, "home.stats")} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />
    </main>
  );
}