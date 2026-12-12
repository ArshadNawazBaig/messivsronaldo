"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import styles from "./interactive-tools.module.css";

export function ToolShare({ hash }: { hash: string }) {
  const [share, setShare] = useState({ url: "", message: "" });
  async function copy() {
    const url = new URL(window.location.href); url.hash = hash;
    setShare({ url: url.href, message: "Copy this link to share your settings." });
    try { await navigator.clipboard.writeText(url.href); setShare({ url: url.href, message: "Comparison link copied." }); } catch { /* Selectable link is the fallback. */ }
  }
  return <div className={styles.share}><button className="text-link" type="button" onClick={copy}><Share2 size={14}/>Share comparison</button>{share.url && <><p role="status">{share.message}</p><input value={share.url} readOnly aria-label="Comparison link" onFocus={event => event.currentTarget.select()}/></>}</div>;
}
