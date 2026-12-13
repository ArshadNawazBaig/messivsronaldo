import type { PlayerId } from "./football";

export type Artwork = PlayerId | "duo";

// A fixed set covers the hero, profiles and small player thumbnails at 1–3x.
// The same names drive both build-time rendering and browser image selection.
const playerWidths = [64, 96, 128, 160, 208, 256, 320, 384, 416, 512, 640, 768];
const widths = { duo: [192, 256, 336, 384, 480, 576, 640, 672, 828, 1008], messi: playerWidths, ronaldo: playerWidths };

export function portraitSizes(artwork: Artwork) {
  return widths[artwork].map(width => ({ artwork, width, file: `${artwork}-${width}.webp` }));
}
