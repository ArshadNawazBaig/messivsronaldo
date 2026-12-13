"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";
import { faFacebookF } from "@fortawesome/free-brands-svg-icons/faFacebookF";
import { faInstagram } from "@fortawesome/free-brands-svg-icons/faInstagram";
import { faXTwitter } from "@fortawesome/free-brands-svg-icons/faXTwitter";
import { faPinterestP } from "@fortawesome/free-brands-svg-icons/faPinterestP";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons/faWhatsapp";
import { X } from "lucide-react";
import { productionOrigin } from "@/lib/site-config";
import { socialImagePath } from "@/lib/social-image";
import styles from "./comparison-share.module.css";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => new URL(process.env.NEXT_PUBLIC_SITE_URL || productionOrigin).origin;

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

function InstagramShare({ url, title }: { url: string; title: string }) {
  const [status, setStatus] = useState<"manual" | "copied" | null>(null);

  async function share() {
    // Instagram has no web composer for a prefilled URL. Offer Direct when
    // the device cannot open its own share sheet.
    const data = { title, url };
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data);
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    setStatus("manual");
    try {
      await navigator.clipboard.writeText(url);
      setStatus(current => current && "copied");
    } catch {
      // The link remains selectable when clipboard access is unavailable.
    }
  }

  return (
    <Popover.Root open={status !== null} onOpenChange={open => {
      if (open) void share();
      else setStatus(null);
    }}>
      <Popover.Trigger className={`football-hover-compact ${styles.icon} ${styles.instagram}`} aria-label="Share on Instagram" title="Share on Instagram">
        <BrandIcon icon={faInstagram} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={styles.popover} aria-label="Share on Instagram" sideOffset={10} collisionPadding={14}>
          <Popover.Close className={styles.close} aria-label="Close Instagram sharing"><X size={17} aria-hidden="true" /></Popover.Close>
          <p role="status">{status === "copied" ? "Link copied. Paste it in an Instagram message." : "Copy this link and paste it in an Instagram message."}</p>
          <input readOnly aria-label="Comparison link" value={url} onFocus={event => event.currentTarget.select()} />
          <a className="football-hover" href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer">
            Open Instagram
          </a>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ComparisonShare({ hash, context }: { hash: string; context: string }) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const pathname = usePathname();
  // Share the visible settings even while a slider URL update is pending.
  const url = `${origin}${pathname}${hash}`;
  const title = `Messi vs Ronaldo · ${context}`;
  const media = new URL(socialImagePath, origin).href;

  return (
    <div role="group" aria-label="Share comparison" className={styles.group}>
      <span className={styles.title}>Share on Social</span>
      <div className={styles.icons}>
        <ShareLink network="Facebook" icon={faFacebookF} className={styles.facebook}
          href={`https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}`} />
        <InstagramShare key={url} url={url} title={title} />
        <ShareLink network="X (Twitter)" icon={faXTwitter} className={styles.twitter}
          href={`https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`} />
        <ShareLink network="Pinterest" icon={faPinterestP} className={styles.pinterest}
          href={`https://www.pinterest.com/pin/create/button/?${new URLSearchParams({ url, media, description: title })}`} />
        <ShareLink network="WhatsApp" icon={faWhatsapp} className={styles.whatsapp}
          href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} />
      </div>
    </div>
  );
}
