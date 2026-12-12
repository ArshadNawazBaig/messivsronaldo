import { readFile } from "node:fs/promises";
import { join } from "node:path";

// ImageResponse needs the WOFF version of the same italic face used by next/font.
export const artworkHeadline = {
  fontFamily: "Barlow Condensed",
  fontWeight: 800,
  fontStyle: "italic",
} as const;

let font: Promise<Buffer> | undefined;

export async function loadArtworkHeadline() {
  font ??= readFile(join(process.cwd(), "public/fonts/og/barlow-condensed-800-italic.woff")).catch(error => {
    font = undefined;
    throw error;
  });
  return {
    name: artworkHeadline.fontFamily,
    weight: artworkHeadline.fontWeight,
    style: artworkHeadline.fontStyle,
    data: await font,
  };
}
