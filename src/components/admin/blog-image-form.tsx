"use client";

import { useEffect, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { Images } from "lucide-react";
import { imageUrlError, imageUrlLimit, safeImage, type BlogDraft } from "@/lib/blog/model";
import styles from "./blog.module.css";

const MediaPicker = dynamic(() => import("./media-library").then(module => module.MediaPicker), { ssr: false });
type ArticleImage = NonNullable<BlogDraft["image"]>;

function ImagePreview({ src }: { src: string }) {
  const [state, setState] = useState<"waiting" | "loading" | "ready" | "failed">("waiting");
  useEffect(() => {
    const timer = setTimeout(() => setState("loading"), 350);
    return () => clearTimeout(timer);
  }, []);

  if (state === "waiting") return null;
  if (state === "failed") return <p role="alert" className="admin-message error">Image preview unavailable. Check that the link opens a public image and allows embedding.</p>;
  return <div className={styles.linkPreview}>
    {state === "loading" && <span role="status">Loading preview…</span>}
    {/* eslint-disable-next-line @next/next/no-img-element -- Preview the direct URL without a server fetch. */}
    <img src={src} alt="Image preview" referrerPolicy="no-referrer" hidden={state !== "ready"}
      onLoad={() => setState("ready")} onError={() => setState("failed")} />
  </div>;
}

export function ImageLinkForm({ initial, cover, disabled, onInsert, onCancel }: {
  initial?: ArticleImage | null;
  cover?: boolean;
  disabled: boolean;
  onInsert: (image: ArticleImage) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState(initial?.path ?? "");
  const [alt, setAlt] = useState(initial?.alt ?? "");
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [error, setError] = useState("");
  const [picker, setPicker] = useState(false);
  const path = url.trim();
  const valid = safeImage(path);

  function insert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid) { setError(imageUrlError); return; }
    if (!alt.trim()) { setError("Describe the image in the alt text field."); return; }
    onInsert({ path, alt: alt.trim(), caption: caption.trim() });
  }

  return <>
    <form className={styles.insertPanel} onSubmit={insert} noValidate onChange={() => setError("")}>
      <fieldset disabled={disabled}>
        <legend>{cover ? "Cover image" : initial ? "Edit image" : "Add an image"}</legend>
        <p className="admin-help">Choose an image from the library or paste a public HTTPS image link.</p>
        <button type="button" className="admin-button" aria-haspopup="dialog" onClick={() => setPicker(true)}><Images size={16} />Media library</button>
        <label className="admin-field">Image URL
          <input type="url" required autoFocus maxLength={imageUrlLimit} value={url} onChange={event => setUrl(event.target.value)}
            autoCapitalize="none" spellCheck={false} placeholder="https://example.com/photo.jpg" />
        </label>
        {valid && <ImagePreview key={path} src={path} />}
        <label className="admin-field">Image description (alt text)
          <input required maxLength={500} value={alt} onChange={event => setAlt(event.target.value)} placeholder="Describe what the image shows" />
        </label>
        <label className="admin-field">Caption / photo credit (optional)
          <input maxLength={500} value={caption} onChange={event => setCaption(event.target.value)} />
        </label>
        {error && <p role="alert" className="admin-message error">{error}</p>}
        <div className={styles.actions}>
          <button className="admin-button primary" type="submit">{cover ? "Use cover image" : initial ? "Update image" : "Add image"}</button>
          <button className="admin-button" type="button" onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
    {picker && <MediaPicker onClose={() => setPicker(false)} onPick={image => {
      setUrl(image.url);
      setError("");
      setPicker(false);
    }} />}
  </>;
}
