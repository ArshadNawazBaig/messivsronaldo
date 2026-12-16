import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { canShareOnDevice, shareOnDevice } from "../social-share";
import styles from "../social-share.module.css";

// Prepare a JPEG before the next tap so the device can open the share sheet
// within the user gesture, including for WebP covers from the media library.
async function prepareCover(image: HTMLImageElement, src: string, articleUrl: string) {
  image.crossOrigin = "anonymous";
  image.referrerPolicy = "no-referrer";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1920 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#0a0d12";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.94));
  if (!blob) throw new Error("Cover unavailable");
  const slug = new URL(articleUrl).pathname.split("/").at(-1);
  return new File([blob], `${slug}.jpg`, { type: "image/jpeg" });
}

export function InstagramCover({ src, articleUrl }: { src: string; articleUrl: string }) {
  const [cover, setCover] = useState<{ file: File; href: string } | "failed" | null>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const image = new Image();
    let disposed = false;
    let href: string | undefined;
    prepareCover(image, src, articleUrl).then(file => {
      if (disposed) return;
      href = URL.createObjectURL(file);
      setCover({ file, href });
    }).catch(() => {
      if (!disposed) setCover("failed");
    });
    return () => {
      disposed = true;
      image.removeAttribute("src");
      if (href) URL.revokeObjectURL(href);
    };
  }, [src, articleUrl]);

  if (!cover) return <p role="status">Preparing cover…</p>;
  if (cover === "failed") {
    return <a href={src} target="_blank" rel="noopener noreferrer">Open original cover</a>;
  }
  const data = { files: [cover.file] };
  return (
    <div className={styles.cover}>
      <p>For a Story or post</p>
      <div className={styles.actions}>
        {canShareOnDevice(data) && (
          <button type="button" className="action-button" onClick={async () => setBlocked(!await shareOnDevice(data))}>
            <Share2 size={16} aria-hidden="true" />Share cover
          </button>
        )}
        <a className="action-button" href={cover.href} download={cover.file.name}>
          <Download size={16} aria-hidden="true" />Save cover
        </a>
      </div>
      {blocked && <p role="status">Save the cover and add it from Instagram.</p>}
    </div>
  );
}
