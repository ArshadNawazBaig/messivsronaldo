import Link from "./public-link";
import { getPublishedData } from "@/lib/server-data";
import { peakYearStudy, peakYearStudyDownload } from "@/lib/peak-year-study";
import styles from "@/app/(public)/insights/[slug]/article.module.css";

export async function PeakYearStudy() {
  const data = await getPublishedData();
  const rows = peakYearStudy(data);
  if (rows.length !== 2) return null;
  const number = (value: number | null, digits = 0) => value === null ? "—" : value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return <section className={styles.tableSection} aria-labelledby="peak-year-calculation" id="peak-year-study" data-peak-year-study>
    <h2 id="peak-year-calculation">The same 50 appearances: a worked comparison</h2>
    <p>This scenario scales each recorded scoring rate to 50 appearances. It does not adjust for opponents, team strength or minutes per appearance.</p>
    <div className={`${styles.tableWrap} ${styles.studyTable}`} role="region" aria-labelledby="peak-year-calculation" tabIndex={0}>
      <table><caption className="sr-only">Peak calendar years</caption>
        <thead><tr><th scope="col">Statistic</th>{rows.map(row => <th key={row.player} scope="col">{row.name} · {row.year}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Goals</th>{rows.map(row => <td key={row.player}>{number(row.goals)}</td>)}</tr>
          <tr><th scope="row">Appearances</th>{rows.map(row => <td key={row.player}>{number(row.appearances)}</td>)}</tr>
          <tr><th scope="row">Goals per appearance</th>{rows.map(row => <td key={row.player}>{number(row.perAppearance, 2)}</td>)}</tr>
          <tr><th scope="row">Goals over 50 appearances (scenario)</th>{rows.map(row => <td key={row.player}>{number(row.over50, 2)}</td>)}</tr>
        </tbody>
      </table>
    </div>
    <p className={styles.tableNote}>Formula: recorded goals ÷ recorded appearances × selected appearances. Rates and differences are calculated before rounding.</p>
    <p className={styles.inlineSources}>{rows.map(row => <a href={row.source} key={row.player} target="_blank" rel="noreferrer">UEFA · {row.name} · {row.year}</a>)}</p>
    <p><a href={peakYearStudyDownload} download>Download the calculation (CSV)</a></p>
    <p>These are separate January–December records for senior club and country, not the 2012/13 club season. The 50-appearance row is a calculation, not a forecast.</p>
    <p><Link href="/club-stats/2012-2013">2012/13 club season</Link>{" · "}<Link href="/seasons/2012">2012</Link>{" · "}<Link href="/seasons/2013">2013</Link></p>
    <p><Link href="#scoring-calculator">Try a different number of appearances</Link></p>
  </section>;
}
