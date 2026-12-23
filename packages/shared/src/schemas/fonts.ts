import { z } from "zod";

/** A Google Font chosen in the CMS: its name as Google lists it, and the weights to load. */
export const fontChoiceSchema = z.object({
  family: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9][A-Za-z0-9 .'-]*$/, "Use the font's name as Google Fonts lists it"),
  weights: z.array(z.number().int().min(100).max(900)).min(1).max(6),
});
export type FontChoice = z.infer<typeof fontChoiceSchema>;

/** One font in Google's list, as the admin offers it. */
export const googleFontSchema = z.object({
  family: z.string(),
  category: z.string(),
  /** Upright weights this font has, e.g. 400 and 700. */
  weights: z.array(z.number().int()).min(1),
});
export type GoogleFont = z.infer<typeof googleFontSchema>;

export const googleFontsResponseSchema = z.object({ fonts: z.array(googleFontSchema) });

/** The Google Fonts stylesheet that loads one choice. Used by the website and by the admin's preview. */
export function googleFontsCssUrl(font: FontChoice): string {
  const weights = [...new Set(font.weights)].sort((a, b) => a - b).join(";");
  return `https://fonts.googleapis.com/css2?family=${font.family.replaceAll(" ", "+")}:wght@${weights}&display=swap`;
}
