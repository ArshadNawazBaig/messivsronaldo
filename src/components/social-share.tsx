import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";
import { faFacebookF } from "@fortawesome/free-brands-svg-icons/faFacebookF";
import { faInstagram } from "@fortawesome/free-brands-svg-icons/faInstagram";
import { faXTwitter } from "@fortawesome/free-brands-svg-icons/faXTwitter";
import { faPinterestP } from "@fortawesome/free-brands-svg-icons/faPinterestP";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons/faWhatsapp";
import { Check, Copy, X } from "lucide-react";
import styles from "./social-share.module.css";

export type ShareTarget = { url: string; title: string; media: string };
export type CopyResult = "copied" | "manual";

export async function copyShareLink(url: string): Promise<CopyResult> {
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "manual";
  }
}

export function canShareOnDevice(data: ShareData) {
  try {
    return typeof navigator !== "undefined" && !!navigator.share && (navigator.canShare?.(data) ?? !data.files);
  } catch {
    return false;
  }
}

export async function shareOnDevice(data: ShareData) {
  try {
    if (!canShareOnDevice(data)) return false;
    await navigator.share(data);
    return true;
  } catch (error) {
    // Cancelling the share sheet should not trigger a clipboard fallback.
    return error instanceof DOMException && error.name === "AbortError";
  }
}

function BrandIcon({ icon }: { icon: IconDefinition }) {
  const [width, height, , , path] = icon.icon;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" aria-hidden="true">
      <path d={Array.isArray(path) ? path.join(" ") : path} />
    </svg>
  );
}

function ShareLink({ network, icon, className, href }: {
  network: string;
  icon: IconDefinition;
  className: string;
  href: string;
}) {
  const label = `Share on ${network}`;
  return (
    <a className={`football-hover-compact ${styles.icon} ${className}`} href={href} target="_blank" rel="noopener noreferrer"
      aria-label={label} title={label}>
      <BrandIcon icon={icon} />
    </a>
  );
}

export function InstagramDirect({ url, linkLabel, status, onCopy }: {
  url: string;
  linkLabel: string;
  status: CopyResult | null;
  onCopy?: () => void;
}) {
  return (
    <>
      <p role="status">{status === "copied" ? "Link copied. Choose a chat on Instagram and paste the link." : "Copy this link, then paste it into an Instagram chat."}</p>
      <div className={styles.linkField}>
        <input key={status === "manual" ? "manual" : "link"} autoFocus={status === "manual"} readOnly aria-label={linkLabel} value={url} onFocus={event => event.currentTarget.select()} />
        {onCopy && (
          <button type="button" className="action-button" aria-label="Copy link" title="Copy link" onClick={onCopy}>
            {status === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          </button>
        )}
      </div>
      <a className="football-hover" href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer">
        <BrandIcon icon={faInstagram} />Open Instagram
      </a>
    </>
  );
}

type InstagramOptions = { onInstagram?: () => void };
function InstagramShare({ url, title, onInstagram }: { url: string; title: string } & InstagramOptions) {
  const [status, setStatus] = useState<CopyResult | null>(null);

  async function share() {
    // Instagram has no web composer for a prefilled URL. Offer Direct when
    // the device cannot open its own share sheet.
    if (await shareOnDevice({ title, url })) return;
    setStatus(await copyShareLink(url));
  }

  const trigger = (
    <button type="button" className={`football-hover-compact ${styles.icon} ${styles.instagram}`} aria-label="Share on Instagram" title="Share on Instagram" onClick={onInstagram ?? share}>
      <BrandIcon icon={faInstagram} />
    </button>
  );
  if (onInstagram) return trigger;

  return (
    <Popover.Root open={status !== null} onOpenChange={open => { if (!open) setStatus(null); }}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={styles.popover} aria-label="Share on Instagram" sideOffset={10} collisionPadding={14}>
          <Popover.Close className={styles.close} aria-label="Close Instagram sharing"><X size={17} aria-hidden="true" /></Popover.Close>
          <InstagramDirect url={url} linkLabel="Comparison link" status={status} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function SocialLinks({ url, title, media, onInstagram }: ShareTarget & InstagramOptions) {
  return (
    <div className={styles.icons}>
      <ShareLink network="Facebook" icon={faFacebookF} className={styles.facebook}
        href={`https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}`} />
      <InstagramShare key={url} url={url} title={title} onInstagram={onInstagram} />
      <ShareLink network="X (Twitter)" icon={faXTwitter} className={styles.twitter}
        href={`https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`} />
      <ShareLink network="Pinterest" icon={faPinterestP} className={styles.pinterest}
        href={`https://www.pinterest.com/pin/create/button/?${new URLSearchParams({ url, media, description: title })}`} />
      <ShareLink network="WhatsApp" icon={faWhatsapp} className={styles.whatsapp}
        href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} />
    </div>
  );
}
