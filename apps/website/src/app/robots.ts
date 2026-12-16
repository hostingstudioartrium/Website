import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Built once at build time, because the site is a static export.
export const dynamic = "force-static";

// Lets search engines read every page and tells them where the sitemap is.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
