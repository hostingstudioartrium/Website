import type { Metadata } from "next";

export const SITE_NAME = "ARTRIUM";

// Set NEXT_PUBLIC_SITE_URL to the final domain (for example https://www.yourdomain.com) when it is chosen.
// Until then, the links point at the current live address.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://website-1hu1.onrender.com").replace(/\/$/, "");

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
