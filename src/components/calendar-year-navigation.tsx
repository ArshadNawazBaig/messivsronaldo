import Link from "./public-link";
import { calendarYearTitle } from "@/lib/archive-summary";
import styles from "./archive-summary.module.css";

export function CalendarYearNavigation({ years, selected }: { years: readonly { year: number }[]; selected?: number }) {
  return <nav className={`${styles.years} panel`} aria-label="Choose a calendar year" data-calendar-years>
    <span className="section-kicker">Choose a calendar year</span>
    <ol>{[...years].sort((a, b) => b.year - a.year).map(({ year }) => <li key={year}>
      <Link href={`/seasons/${year}`} prefetch={false} aria-current={selected === year ? "page" : undefined} aria-label={calendarYearTitle(year)}>{year}</Link>
    </li>)}</ol>
  </nav>;
}
