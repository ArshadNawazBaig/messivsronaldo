"use client";

/* eslint-disable @next/next/no-img-element -- Cloudinary serves the resized thumbnails directly. */
import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, ImagePlus, Images, RefreshCw, Search, Trash2, Upload, X } from "lucide-react";
import { mediaLimit, mediaTypes, type LibraryImage, type MediaPage } from "@/lib/blog/media";
import styles from "./media-library.module.css";

const endpoint = "/api/admin/media";
type PickImage = (image: LibraryImage) => void;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error ?? "Could not reach the media library. Try again.");
  return result;
}

function mergeImages(previous: LibraryImage[], incoming: LibraryImage[]) {
  return [...new Map([...previous, ...incoming].map(image => [image.id, image])).values()]
    .sort((a, b) => b.created.localeCompare(a.created));
}

export function MediaLibrary({ onPick }: { onPick?: PickImage }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [next, setNext] = useState<string>();
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState("Loading images…");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");
  const [dragging, setDragging] = useState(false);
  const [request, setRequest] = useState<{ cursor?: string }>({});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const { cursor } = request;
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    api<MediaPage>(endpoint + query, { signal }).then(result => {
      if (signal.aborted) return;
      setImages(previous => mergeImages(cursor ? previous : [], result.images));
      setNext(result.next);
    }).catch(err => {
      if (!signal.aborted) setError(err.message);
    }).finally(() => {
      if (!signal.aborted) setBusy("");
    });
    return () => controller.abort();
  }, [request]);

  function refresh(cursor?: string) {
    setBusy("Loading images…");
    setError("");
    setNotice("");
    setRequest({ cursor });
  }

  async function upload(files: File[]) {
    if (onPick || busy || !files.length) return;
    setNotice("");
    setError("");
    const failed: string[] = [];
    let uploaded = 0;
    for (const [index, file] of files.entries()) {
      setBusy(`Uploading ${index + 1} of ${files.length}…`);
      if (!mediaTypes.includes(file.type) || file.size > mediaLimit) {
        failed.push(`${file.name} must be JPEG, PNG, WebP or AVIF up to 8 MB.`);
        continue;
      }
      try {
        const { image } = await api<{ image: LibraryImage }>(`${endpoint}?name=${encodeURIComponent(file.name)}`, {
          method: "POST", headers: { "Content-Type": file.type }, body: file,
        });
        setImages(previous => mergeImages(previous, [image]));
        uploaded++;
      } catch (err) { failed.push(`${file.name} — ${(err as Error).message}`); }
    }
    if (uploaded) {
      setFilter("");
      setNotice(`Uploaded ${uploaded} ${uploaded === 1 ? "image" : "images"} to Cloudinary.`);
    }
    setError(failed.join(" "));
    setBusy("");
  }

  async function remove(image: LibraryImage) {
    if (busy || !window.confirm(`Delete “${image.name}” from the media library and Cloudinary? This can break any links shared outside the site.`)) return;
    setBusy("Deleting from Cloudinary…");
    setNotice("");
    setError("");
    try {
      const response = await api<{ deleted: boolean }>(`${endpoint}?id=${encodeURIComponent(image.id)}`, { method: "DELETE" });
      if (!response.deleted) throw new Error("Deletion was not confirmed. Refresh the library.");
      setImages(previous => previous.filter(item => item.id !== image.id));
      setNotice(`Deleted “${image.name}” from Cloudinary.`);
    } catch (err) { setError((err as Error).message); } finally { setBusy(""); }
  }

  async function copy(image: LibraryImage) {
    setError("");
    setNotice("");
    try {
      await navigator.clipboard.writeText(image.url);
      setCopied(image.id);
      setNotice("Image link copied.");
    } catch { setError("Open the image in a new tab to copy its address."); }
  }

  const shown = images.filter(item => item.name.toLowerCase().includes(filter.trim().toLowerCase()));
  return <div className={styles.library}>
    {!onPick && <div className={styles.drop} data-dragging={dragging}
      onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => { event.preventDefault(); setDragging(false); void upload(Array.from(event.dataTransfer.files)); }}>
      <ImagePlus size={28} aria-hidden="true" />
      <div><strong>Drop images here</strong><p>JPEG, PNG, WebP or AVIF up to 8 MB each. Uploaded images have public links.</p></div>
      <input type="file" accept={mediaTypes.join(",")} aria-label="Image files" multiple hidden ref={fileInput}
        onChange={event => { void upload(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ""; }} />
      <button className="admin-button primary" type="button" disabled={!!busy} onClick={() => fileInput.current?.click()}><Upload size={16} />Upload images</button>
    </div>}
    <div className={styles.tools}>
      <label className={styles.search}><Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Search images" placeholder="Search images by name" value={filter} onChange={event => setFilter(event.target.value)} />
      </label>
      <button type="button" className="admin-button" disabled={!!busy} onClick={() => refresh()}><RefreshCw size={15} />Refresh</button>
      {onPick && <a className="admin-button" href="/admin/media" target="_blank" rel="noopener noreferrer">Manage images <ExternalLink size={14} /></a>}
    </div>
    {error && <p role="alert" className="admin-message error">{error}</p>}
    <p role="status" className={styles.status}>{busy || notice || (images.length ? `${shown.length} ${shown.length === 1 ? "image" : "images"}${next ? " loaded" : ""}` : "")}</p>
    {!busy && !error && !shown.length && <div className={styles.empty}>
      <Images size={34} aria-hidden="true" />
      <strong>{filter ? "No matching images" : "Your media library is empty"}</strong>
      <p>{filter ? (next ? "Load more images or try another name." : "Try another name or clear your search.") : onPick ? "Open Manage images to upload, then refresh here." : "Upload your first image to use it in a post."}</p>
    </div>}
    <div className={styles.grid} aria-busy={!!busy}>
      {shown.map(image => {
        const preview = <><div className={styles.thumb}><img src={image.thumbnail} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" /></div>
          <div className={styles.meta}><strong title={image.name}>{image.name}</strong><span>{image.width} × {image.height} · {Math.ceil(image.bytes / 1024)} KB</span></div></>;
        return <div key={image.id} className={styles.card}>
          {onPick ? <button className={styles.pick} type="button" aria-label={`Use ${image.name}`} onClick={() => onPick(image)}>{preview}</button>
            : <>
              <a href={image.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${image.name} in a new tab`}>{preview}</a>
              <div className={styles.actions}>
                <button type="button" className="admin-button" onClick={() => copy(image)}>{copied === image.id ? <Check size={14} /> : <Copy size={14} />}Copy link</button>
                <button type="button" className="admin-button" aria-label={`Delete ${image.name}`} disabled={!!busy} onClick={() => remove(image)}><Trash2 size={16} /></button>
              </div>
            </>}
        </div>;
      })}
    </div>
    {next && <button className="admin-button" type="button" onClick={() => refresh(next)} disabled={!!busy}>Load more images</button>}
  </div>;
}

export function MediaPicker({ onPick, onClose }: { onPick: PickImage; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog aria-label="Choose an image" ref={dialog} className={styles.dialog} onCancel={onClose}>
    <header><h2>Media library</h2><button type="button" aria-label="Close media library" className="admin-button" onClick={onClose}><X size={18} /></button></header>
    <MediaLibrary onPick={onPick} />
  </dialog>;
}
