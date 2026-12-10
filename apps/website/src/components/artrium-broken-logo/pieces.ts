// The ARTRIUM logo (public/brand/artrium-logo.png, 1972 × 798 px) cut into four pieces, saved as transparent PNGs in
// public/brand/artrium-broken-logo/. Each piece's place and size in the whole logo, in % of the logo's width and
// height, so the pieces fit back together exactly at any size.
//
// The pieces come in in the order of this list: ART, the arch, RIUM, then STUDIO.
// `from` is where the piece flies in from, in screen widths (x) and heights (y) away from its place, and `spin` how
// far it is turned (degrees) when it sets off.

export type LogoPiece = {
  name: string;
  src: string;
  left: number;
  top: number;
  width: number;
  from: { x: number; y: number };
  spin: number;
};

export const LOGO_RATIO = 1972 / 798;

export const LOGO_PIECES: LogoPiece[] = [
  // 1. "ART", top left: from the left.
  { name: "ART", src: "/brand/artrium-broken-logo/art.png", left: 16.278, top: 12.531, width: 42.748, from: { x: -1.1, y: -0.5 }, spin: -40 },
  // 2. The arch, top right: drops from above.
  { name: "arch", src: "/brand/artrium-broken-logo/arch.png", left: 60.903, top: 0, width: 20.081, from: { x: 0.25, y: -1.2 }, spin: 25 },
  // 3. "RIUM", bottom right, one word: drops from above.
  { name: "RIUM", src: "/brand/artrium-broken-logo/rium.png", left: 25.761, top: 59.023, width: 74.239, from: { x: 0.1, y: -1.2 }, spin: 12 },
  // 4. "STUDIO", bottom left, last: from below on the left.
  { name: "STUDIO", src: "/brand/artrium-broken-logo/studio.png", left: 0.203, top: 59.524, width: 32.809, from: { x: -0.6, y: 1.1 }, spin: -25 },
];