"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { ArrowLeft, Check, Link2, MoreHorizontal, Share2, X } from "lucide-react";
import { canShareOnDevice, copyShareLink, InstagramDirect, shareOnDevice, SocialLinks, type CopyResult, type ShareTarget } from "../social-share";
import styles from "../social-share.module.css";
import { InstagramCover } from "./instagram-cover";

type ArticleShareProps = ShareTarget & { cover?: string };

function ArticleShareOptions({ title, url, media, cover }: ArticleShareProps) {
  const [status, setStatus] = useState<CopyResult | "unavailable" | null>(null);
  const [showInstagram, setShowInstagram] = useState(false);

  function shareOnInstagram() {
    // A URL share sheet cannot target Instagram. Copy while the tap is still
    // active, and keep the link and Direct inbox accessible on every device.
    setShowInstagram(true);
    setStatus(null);
    void copyLink();
  }

  async function copyLink() {
    setStatus(await copyShareLink(url));
  }

  async function moreApps() {
    if (await shareOnDevice({ title, url })) return;
    setStatus("unavailable");
  }

  const close = <Popover.Close className={styles.close} aria-label="Close sharing"><X size={17} aria-hidden="true" /></Popover.Close>;
  if (showInstagram) {
    return (
      <>
        <button type="button" autoFocus className={styles.back} aria-label="Back to sharing options" onClick={() => setShowInstagram(false)}>
          <ArrowLeft size={16} aria-hidden="true" />Instagram
        </button>
        {close}
        <InstagramDirect url={url} linkLabel="Article link" status={status === "unavailable" ? null : status} onCopy={copyLink} />
        {cover && <InstagramCover src={cover} articleUrl={url} />}
      </>
    );
  }

  return (
    <>
      <strong>Share article</strong>
      {close}
      <SocialLinks url={url} title={title} media={media} onInstagram={shareOnInstagram} />
      <div className={styles.actions}>
        <button type="button" className="action-button" aria-live="polite" onClick={copyLink}>
          {status === "copied" ? <Check size={17} aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
          {status === "copied" ? "Link copied" : "Copy link"}
        </button>
        {canShareOnDevice({ title, url }) && (
          <button type="button" className="action-button" onClick={moreApps}>
            <MoreHorizontal size={17} aria-hidden="true" />More apps
          </button>
        )}
      </div>
      {status === "unavailable" && <p role="status">Sharing is unavailable. Copy the link to share it in another app.</p>}
      {status === "manual" && (
        <>
          <p role="status">Select and copy the article link.</p>
          <input autoFocus readOnly aria-label="Article link" value={url} onFocus={event => event.currentTarget.select()} />
        </>
      )}
    </>
  );
}

export function ArticleShare(props: ArticleShareProps) {
  return (
    <Popover.Root>
      <Popover.Trigger className={`action-button ${styles.trigger}`} aria-label="Share article">
        <Share2 size={16} aria-hidden="true" />Share
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={`${styles.popover} ${styles.article}`} aria-label="Share article" align="end" sideOffset={10} collisionPadding={14}>
          <ArticleShareOptions {...props} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
