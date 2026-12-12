import type { ReactNode } from "react";
import Image from "next/image";
import { players, type PlayerId } from "@/lib/football";
import Link from "./public-link";
import styles from "./rivalry-hero.module.css";

function Portrait({ player }: { player: PlayerId }) {
  return (
    <Link
      className={`${styles.portrait} ${styles[player]}`}
      href={`/players/${player}`}
      aria-label={`View ${players[player].name}'s profile`}
    >
      <Image
        src="/images/brand/rivalry-duo.png"
        alt=""
        width={1536}
        height={1024}
        sizes="(max-width: 580px) 49vw, (max-width: 760px) 250px, 336px"
        loading="eager"
        fetchPriority="high"
        quality={85}
      />
    </Link>
  );
}

export function RivalryHero({ heading }: { heading?: ReactNode }) {
  return (
    <div
      className={`${styles.showdown} ${heading ? styles.compact : ""}`}
      id={heading ? undefined : "page-introduction"}
    >
      <div className={styles.pitch} aria-hidden="true">
        <div className={styles.texture} />
        <i>{players.messi.number}</i>
        <i>{players.ronaldo.number}</i>
      </div>
      <div className={styles.mast}>
        <Portrait player="messi" />
        {heading ? (
          <h1>{heading}</h1>
        ) : (
          <h1>
            <span>Messi</span> <em>vs</em> <span>Ronaldo</span>
          </h1>
        )}
        <Portrait player="ronaldo" />
      </div>
    </div>
  );
}

export function PageIntro({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <header className="page-intro comparison-intro" id="page-introduction">
      <RivalryHero heading={heading} />
      {children}
    </header>
  );
}
