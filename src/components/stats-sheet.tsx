"use client";

import type { ReactElement, ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { ComparisonShare } from "./comparison-share";
import styles from "./stats-sheet.module.css";

type StatsSheetProps = {
  title: string;
  trigger: ReactElement;
  shareHash: string;
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function StatsSheet({ title, trigger, shareHash, children, open, onOpenChange }: StatsSheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      {/* Keep the comparison styles and sizing variables inherited from the page. */}
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content
        className={styles.sheet}
        aria-describedby={undefined}
        aria-modal="true"
        onKeyDown={event => {
          // Release the modal before the site search shortcut opens its own dialog.
          if ((event.ctrlKey || event.metaKey) && event.key === "k") onOpenChange(false);
        }}
      >
        <header className={styles.header}>
          <div className={styles.bar}>
            <div className={styles.heading}>
              <span className="section-kicker">MESSI VS RONALDO</span>
              <Dialog.Title>{title} stats</Dialog.Title>
            </div>
            <Dialog.Close className={styles.close} aria-label="Close statistics">
              <X size={21} aria-hidden="true" />
            </Dialog.Close>
            <div className={styles.actions}>
              <ComparisonShare context={`${title} stats`} hash={shareHash} />
            </div>
          </div>
        </header>
        <div className={styles.scroll} tabIndex={0} role="region" aria-label="Statistics">
          <div className={styles.content}>{children}</div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
