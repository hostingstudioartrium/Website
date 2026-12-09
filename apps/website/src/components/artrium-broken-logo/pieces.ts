// The ARTRIUM logo (public/brand/artrium-logo.png, 1972 × 798 px) cut into five pieces, saved as transparent PNGs in
// public/brand/artrium-broken-logo/. Each piece's place and size in the whole logo, in % of the logo's width and
// height, so the pieces fit back together exactly at any size.
//
// `from` is where the piece flies in from, in screen widths (x) and heights (y) away from its place, and `spin` how
// far it is turned (degrees) when it sets off. Every piece comes from a different side, except the R, which fills with colour.

export type LogoPiece = {
  name: string;
  src: string;
  left: number;
  top: number;
  width: number;
  from: { x: number; y: number };
  spin: number;
  /** Instead of flying in, the piece first shows as an outline, then colour fills it from the bottom up. */
  pour?: boolean;
};

/** The lower R's outline (r-outline.png), shown before the colour fills it. */
export const R_OUTLINE = "/brand/artrium-broken-logo/r-outline.png";

export const LOGO_RATIO = 1972 / 798;

export const LOGO_PIECES: LogoPiece[] = [
  // "ART", top left: from the left.
  { name: "ART", src: "/brand/artrium-broken-logo/art.png", left: 16.278, top: 12.531, width: 42.748, from: { x: -1.1, y: -0.5 }, spin: -40 },
  // The arch, top right: drops from above.
  { name: "arch", src: "/brand/artrium-broken-logo/arch.png", left: 60.903, top: 0, width: 20.081, from: { x: 0.25, y: -1.2 }, spin: 25 },
  // "IUM", bottom right: from the right.
  { name: "IUM", src: "/brand/artrium-broken-logo/ium.png", left: 46.552, top: 59.023, width: 53.448, from: { x: 1.1, y: 0.35 }, spin: 30 },
  // "STUDIO", bottom left: from below on the left.
  { name: "STUDIO", src: "/brand/artrium-broken-logo/studio.png", left: 0.203, top: 59.524, width: 32.809, from: { x: -0.6, y: 1.1 }, spin: -25 },
  // The lower "R", in the middle, last: drawn as an outline, then filled with colour.
  { name: "R", src: "/brand/artrium-broken-logo/r.png", left: 25.761, top: 59.148, width: 18.306, from: { x: 0, y: 0 }, spin: 0, pour: true },
];
