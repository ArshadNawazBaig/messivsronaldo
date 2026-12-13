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
import { ArrowUpRight, X } from "lucide-react";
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
    <Popover.Root open={status !== null} onOpenChange={open => open ? void share() : setStatus(null)}>
      <Popover.Trigger className={`${styles.icon} ${styles.instagram}`} aria-label="Share on Instagram" title="Share on Instagram">
        <BrandIcon icon={faInstagram} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={styles.popover} aria-label="Share on Instagram" sideOffset={10} collisionPadding={14}>
          <Popover.Close className={styles.close} aria-label="Close Instagram sharing"><X size={17} aria-hidden="true" /></Popover.Close>
          <p role="status">{status === "copied" ? "Link copied. Paste it in an Instagram message." : "Copy this link and paste it in an Instagram message."}</p>
          <input readOnly aria-label="Comparison link" value={url} onFocus={event => event.currentTarget.select()} />
          <a href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer">
            Open Instagram <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ComparisonShare({ hash, context }: { hash: string; context: string }) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  // Serialize the visible controls directly, even while a slider URL update is pending.
  const pathname = usePathname();
  const url = `${origin}${pathname}${hash}`;
  const title = `Messi vs Ronaldo · ${context}`;
  const media = new URL(socialImagePath, origin).href;
  const links = [
    { label: "Facebook", icon: faFacebookF, style: styles.facebook,
      href: `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}` },
    { label: "Instagram" },
    { label: "X (Twitter)", icon: faXTwitter, style: styles.twitter,
      href: `https://x.com/intent/post?${new URLSearchParams({ text: title, url })}` },
    { label: "Pinterest", icon: faPinterestP, style: styles.pinterest,
      href: `https://www.pinterest.com/pin/create/button/?${new URLSearchParams({ url, media, description: title })}` },
    { label: "WhatsApp", icon: faWhatsapp, style: styles.whatsapp,
      href: `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}` },
  ];

  return (
    <div role="group" aria-label="Share comparison" className={styles.group}>
      {links.map(({ label, style, icon, href }) => icon ? (
        <a key={label} className={`${styles.icon} ${style}`} href={href} target="_blank" rel="noopener noreferrer"
          aria-label={`Share on ${label}`} title={`Share on ${label}`}>
          <BrandIcon icon={icon} />
        </a>
      ) : (
        <InstagramShare key={url} url={url} title={title} />
      ))}
    </div>
  );
}
