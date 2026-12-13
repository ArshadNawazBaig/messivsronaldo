import type { ImageProps } from "next/image";
import { AppImage } from "./app-image";
import { playerPortraits } from "@/lib/player-artwork";
import { portraitSizes, type Artwork } from "@/lib/portrait-sizes";

type PlayerImageProps = Pick<ImageProps, "alt" | "sizes" | "width" | "height" | "fetchPriority" | "style" | "className"> & {
  artwork: Artwork;
};

// The PNG fallback also supports older clients and image crawlers. Browsers
// select one prebuilt WebP without calling the runtime image optimizer.
export function PlayerImage({ artwork, ...props }: PlayerImageProps) {
  const src = artwork === "duo" ? "/images/brand/rivalry-duo.png" : playerPortraits[artwork].src;
  const srcSet = portraitSizes(artwork).map(({ file, width }) => `/images/portraits/${file} ${width}w`).join(", ");
  return <AppImage {...props} src={src} webpSrcSet={srcSet} fallback="portrait" />;
}
