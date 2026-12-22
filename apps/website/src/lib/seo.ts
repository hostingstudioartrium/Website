import type { Metadata } from "next";

export const SITE_NAME = "ARTRIUM";

// The website's own address, for search engines and shared links. On Vercel it is the project's main address, which
// becomes your domain by itself once the domain is connected there. NEXT_PUBLIC_SITE_URL overrides it.
// Server only: VERCEL_PROJECT_PRODUCTION_URL is not known in the browser.
const vercelAddress = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || (vercelAddress ? `https://${vercelAddress}` : "https://website-pi-ashy-86.vercel.app")
).replace(/\/$/, "");

type PageSeo = {
  title: string;
  description: string;
  /** The page's address on the site, with its trailing slash, e.g. "/work/". */
  path: string;
  /** false keeps a page out of search results (used for placeholder pages). */
  index?: boolean;
};

// Title, description, canonical link and social-share text for one page.
export function pageMetadata({ title, description, path, index = true }: PageSeo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index, follow: true },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
    },
  };
}
