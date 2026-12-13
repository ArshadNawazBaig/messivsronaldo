import Image, { type ImageProps } from "next/image";
import { playerPortraits } from "@/lib/player-artwork";
import { portraitSizes, type Artwork } from "@/lib/portrait-sizes";

type PlayerImageProps = Pick<ImageProps, "alt" | "sizes" | "width" | "height" | "loading" | "fetchPriority" | "style"> & {
  artwork: Artwork;
};

// The PNG fallback also supports older clients and image crawlers. Browsers
// select one prebuilt WebP without calling the runtime image optimizer.
export function PlayerImage({ artwork, sizes, alt, ...props }: PlayerImageProps) {
  const src = artwork === "duo" ? "/images/brand/rivalry-duo.png" : playerPortraits[artwork].src;
  const srcSet = portraitSizes(artwork).map(({ file, width }) => `/images/portraits/${file} ${width}w`).join(", ");
  return <picture style={{ display: "contents" }}>
    <source type="image/webp" srcSet={srcSet} sizes={sizes} />
    <Image src={src} alt={alt} unoptimized {...props} />
  </picture>;
}
