import { pageMetadata } from "@/lib/seo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { IdeasBecomePlaces } from "@/components/sections/what-we-create/IdeasBecomePlaces";
import { JourneyTimeline } from "@/components/sections/what-we-create/JourneyTimeline";
import { SelectedWorks } from "@/components/sections/what-we-create/SelectedWorks";
import { StoryCards } from "@/components/sections/what-we-create/StoryCards";
import { TestimonialsCarousel } from "@/components/sections/what-we-create/TestimonialsCarousel";
import { WcwHero } from "@/components/sections/what-we-create/WcwHero";
import { getPageSections, getSettings, section } from "@/lib/content";

// What we create (/what-we-create/). Every section's copy and media comes from the CMS.
export const metadata = pageMetadata({
  title: "What We Create",
  description: "Architecture, interiors and experiential design: the spaces, places and experiences ARTRIUM creates.",
  path: "/what-we-create/",
});

export default async function WhatWeCreatePage() {
  const [sections, footer, settings] = await Promise.all([
    getPageSections("what-we-create"),
    getPageSections("global"),
    getSettings(),
  ]);

  return (
    <main className="flex-1 bg-white">
      <WcwHero content={section(sections, "wcw.hero")} />
      <StoryCards content={section(sections, "wcw.story")} />
      <IdeasBecomePlaces content={section(sections, "wcw.ideas")} />
      <JourneyTimeline content={section(sections, "wcw.journey")} />
      <TestimonialsCarousel content={section(sections, "wcw.testimonials")} />
      <SelectedWorks content={section(sections, "wcw.selectedWorks")} />
      <SiteFooter content={section(footer, "global.footer")} settings={settings} nav={section(footer, "global.header").nav} />
    </main>
  );
}

