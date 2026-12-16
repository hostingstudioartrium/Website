import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Built once at build time, because the site is a static export.
export const dynamic = "force-static";

// The pages search engines should index. The Journal is left out until its content is ready.
const PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/what-we-create/", priority: 0.8 },
  { path: "/how-we-create/", priority: 0.8 },
  { path: "/work/", priority: 0.8 },
  { path: "/contact/", priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority,
  }));
}
