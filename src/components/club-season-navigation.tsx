import Link from "./public-link";
import { clubSeasons, clubSeasonTitle } from "@/lib/club-seasons";
import styles from "./archive-summary.module.css";

export function ClubSeasonNavigation({ selected }: { selected?: string }) {
  return <nav className={`${styles.years} panel`} aria-label="Choose a club season" data-club-seasons>
    <span className="section-kicker">Choose a club season</span>
    <ol>{[...clubSeasons].reverse().map(season => <li key={season.slug}>
      <Link href={`/club-stats/${season.slug}`} prefetch={false} aria-current={selected === season.slug ? "page" : undefined} aria-label={clubSeasonTitle(season)}>{season.label}{season.inProgress && <span className="sr-only"> · In progress</span>}</Link>
    </li>)}</ol>
  </nav>;
}
