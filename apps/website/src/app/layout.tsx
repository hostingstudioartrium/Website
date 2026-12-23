import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Serif_Display, Geist, Geist_Mono, Manrope, Playfair_Display } from "next/font/google";
import { PageTransition } from "@/components/animations/PageTransition";
import { SiteLoader } from "@/components/animations/SiteLoader";
import { ScrollRefresh } from "@/components/animations/ScrollRefresh";
import { SmoothScroll } from "@/components/animations/SmoothScroll";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BackToTop } from "@/components/ui/scroll/BackToTop";
import { CustomScrollbar } from "@/components/ui/scroll/CustomScrollbar";
import "lenis/dist/lenis.css";
import "./globals.css";
import { PreloadImages } from "@/components/media/PreloadImages";
import { googleFontsCssUrl, type SettingsData } from "@artrium/shared";
import { getFirstImageKeys, getPageSections, getSettings, section } from "@/lib/content";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { mediaUrl } from "@/lib/media";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

// Homepage design (Figma "ARTRIUM 1"): DM Serif Display for the bold headings, Playfair Display for the lighter
// "Our Approach" title, and Manrope for body copy. The PDF export does not name its fonts, so these were matched
// by eye and by measured text widths.
const dmSerif = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: "400",
});

const playfair = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ARTRIUM — Architecture & Experiential Design", template: "%s | ARTRIUM" },
  description: "ARTRIUM is an architecture and experiential design studio creating spaces, places and experiences.",
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

// Organisation details for search engines (schema.org). Add the address and phone when they are confirmed.
const organisationData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: SITE_URL + "/brand/artrium-logo.png",
  description: "ARTRIUM is an architecture and experiential design studio.",
};

// Photos of each page that are downloaded ahead. Every photo here costs bandwidth on every first visit (Cloudinary's free
// plan has about 25 GB per 30 days), so only the top of each page; the rest load when the visitor scrolls near them.
const PRELOAD_PER_PAGE = 3;

/** The fonts chosen in the CMS (Settings) replace the built-in ones: headings and display text, then body text and menus. */
function siteFonts(settings: SettingsData): CSSProperties {
  const vars: Record<string, string> = {};
  const stack = (family: string) => `"${family}", Arial, Helvetica, sans-serif`;
  if (settings.headingFont) {
    for (const name of ["--font-display", "--font-didone", "--font-playfair"]) vars[name] = stack(settings.headingFont.family);
  }
  if (settings.bodyFont) {
    for (const name of ["--font-sans", "--font-body"]) vars[name] = stack(settings.bodyFont.family);
  }
  return vars as CSSProperties;
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const global = await getPageSections("global");
  const settings = await getSettings();
  const photoUrls = (await getFirstImageKeys(PRELOAD_PER_PAGE)).map((key) => mediaUrl(key) ?? "");

  return (
    <html
      lang="en"
      style={siteFonts(settings)}
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} ${dmSerif.variable} ${playfair.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {[...new Set([settings.headingFont, settings.bodyFont].flatMap((font) => (font ? [googleFontsCssUrl(font)] : [])))].map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="default" />
        ))}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationData) }} />
        <SiteLoader />
        <SiteHeader content={section(global, "global.header")} />
        {children}
        <ScrollRefresh />
        <SmoothScroll />
        <CustomScrollbar />
        <BackToTop />
        <PageTransition />
        <PreloadImages urls={photoUrls.filter(Boolean)} />
        {/* Without JavaScript nothing rises, so show the text where it is. */}
        <noscript>
          <style>{".rise-start { visibility: visible; } .site-loader { display: none; }"}</style>
        </noscript>
      </body>
    </html>
  );
}
