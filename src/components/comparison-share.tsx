"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { productionOrigin } from "@/lib/site-config";
import { socialImagePath } from "@/lib/social-image";
import { SocialLinks } from "./social-share";
import styles from "./social-share.module.css";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => new URL(process.env.NEXT_PUBLIC_SITE_URL || productionOrigin).origin;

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
      <SocialLinks url={url} title={title} media={media} />
    </div>
  );
}
