import type { ImageProps } from "next/image";
import { AppImage } from "../app-image";

type ArticleImageProps = Pick<ImageProps, "alt" | "title" | "onLoad" | "onError"> & {
  src: string;
  preview?: boolean;
};

// Pasted URLs don't include dimensions. Reserve the editorial aspect ratio
// while loading, then let the original image keep its natural proportions.
export function ArticleImage({ preview, ...props }: ArticleImageProps) {
  return <AppImage
    {...props}
    width={1200}
    height={630}
    sizes={preview ? "(max-width: 400px) 80vw, 360px" : "(max-width: 800px) calc(100vw - 32px), 760px"}
    referrerPolicy="no-referrer"
    fallback="pitch"
  />;
}
