"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import { useState } from "react";
import { fallbackImage, type ImageFallback } from "./image-fallback";

type AppImageProps = Omit<ImageProps, "src" | "loading" | "preload" | "priority" | "unoptimized" | "loader" | "overrideSrc"> & {
  src: string;
  webpSrcSet?: string;
  fallback?: ImageFallback;
};

// Only transform original library URLs. Signed links and existing thumbnails
// must keep their exact URL, and private media must retain the user's cookies.
const libraryImage = /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/(?:v\d+\/)?the-rivalry\/[\w-]+\.webp$/;
function libraryLoader({ src, width }: ImageLoaderProps) {
  return src.replace("/image/upload/", `/image/upload/c_limit,w_${width},q_auto,f_auto/`);
}

export function AppImage(props: AppImageProps) {
  // Editing a link or switching players must give the new URL a fresh attempt.
  return <ImageWithFallback key={props.src} {...props} />;
}

function ImageWithFallback({ src, alt, webpSrcSet, fallback = "badge", onError, onLoad, ...props }: AppImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    // Drop the picture sources, loader and event handlers together. Otherwise
    // the browser can keep selecting the failed candidate over the fallback.
    return <Image
      key="fallback"
      {...props}
      src={fallbackImage(fallback)}
      alt={alt}
      loading="lazy"
      data-image-fallback={fallback}
    />;
  }

  const loader = libraryImage.test(src) ? libraryLoader : undefined;
  const image = <Image
    {...props}
    src={src}
    alt={alt}
    loading="lazy"
    loader={loader}
    unoptimized={!!webpSrcSet || (!loader && !src.startsWith("/images/"))}
    onLoad={onLoad}
    onError={event => {
      setFailed(true);
      onError?.(event);
    }}
  />;
  if (!webpSrcSet) return image;
  return <picture style={{ display: "contents" }}>
    <source type="image/webp" srcSet={webpSrcSet} sizes={props.sizes} />
    {image}
  </picture>;
}
