import { googleFontSchema, type GoogleFont } from "@artrium/shared";
import { z } from "zod";
import { AppError } from "../errors";

// The list of every font on Google Fonts. It is public and needs no key; the browser cannot read it (Google does not allow
// it), so the server reads it and passes on only the names and weights.
const SOURCE = "https://fonts.google.com/metadata/fonts";
const HOUR_MS = 60 * 60 * 1000;

const sourceSchema = z.object({
  familyMetadataList: z.array(z.object({ family: z.string(), category: z.string(), fonts: z.record(z.string(), z.unknown()) })),
});

let cache: { at: number; fonts: GoogleFont[] } | null = null;

/** Every font on Google Fonts. Kept for an hour: the list changes rarely. */
export async function listGoogleFonts(): Promise<GoogleFont[]> {
  if (cache && Date.now() - cache.at < HOUR_MS) return cache.fonts;

  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!response?.ok) {
    throw new AppError(502, "FONTS_UNAVAILABLE", "The font list could not be loaded from Google Fonts. Try again in a minute.");
  }
  // Google puts ")]}'" in front of the JSON so that it cannot be read by other sites. Remove it first.
  const text = (await response.text()).replace(/^\)\]\}'\n?/, "");
  const parsed = sourceSchema.parse(JSON.parse(text));

  const fonts = parsed.familyMetadataList
    .map((item) => ({
      family: item.family,
      category: item.category,
      // Keys are weights ("400"), or italics ("400i"): only the upright ones are kept.
      weights: Object.keys(item.fonts)
        .filter((key) => /^\d{3}$/.test(key))
        .map(Number),
    }))
    .filter((item) => item.weights.length > 0)
    .map((item) => googleFontSchema.parse(item));

  cache = { at: Date.now(), fonts };
  return fonts;
}
