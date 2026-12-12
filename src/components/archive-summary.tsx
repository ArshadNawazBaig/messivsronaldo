import Link from "./public-link";
import { calendarSummaryRows, seasonSummaryRows, type SummaryRow } from "@/lib/archive-summary";
import { sources } from "@/lib/football";
import type { CalendarYear } from "@/lib/published-data";
import { seasons, type SeasonRecord } from "@/lib/seasons";
import styles from "./archive-summary.module.css";
import { ScoringAnalysis } from "./scoring-analysis";

export function SummaryTable({ title, rows, variant }: { title: string; rows: SummaryRow[]; variant?: "panel" }) {
  const isPanel = variant === "panel";
  return <table className={`${styles.table}${isPanel ? ` ${styles.seasonTable}` : ""}`} dir="ltr">
    <caption className={isPanel ? "sr-only" : undefined} dir="auto">{title}</caption>
    <colgroup><col className={styles.playerColumn}/><col className={styles.labelColumn}/><col className={styles.playerColumn}/></colgroup>
    <thead><tr>
      <th scope="col">{isPanel ? <span className={styles.playerHeading} dir="auto"><span>Lionel</span><strong data-heading>Messi</strong></span> : "Messi"}</th>
      <th scope="col"><span className={isPanel ? styles.columnLabel : "sr-only"}>Statistic</span></th>
      <th scope="col">{isPanel ? <span className={styles.playerHeading} dir="auto"><span>Cristiano</span><strong data-heading>Ronaldo</strong></span> : "Ronaldo"}</th>
    </tr></thead>
    <tbody>{rows.map((row, index) => {
      const { messi, ronaldo } = row.values;
      const comparable = messi !== null && ronaldo !== null;
      const leader = !comparable || messi === ronaldo ? null : (row.lowerIsBetter ? messi < ronaldo : messi > ronaldo) ? "messi" : "ronaldo";
      const total = comparable ? messi + ronaldo : 0;
      const share = comparable && total > 0 ? messi / total * 100 : null;
      const format = (value: number | null) => value === null ? "—" : value.toLocaleString("en-US", { minimumFractionDigits: row.decimals ?? 0, maximumFractionDigits: row.decimals ?? 0 });
      return <tr key={row.label} data-rate-start={isPanel && row.decimals !== undefined && rows[index - 1]?.decimals === undefined}>
        <td className={styles.value} data-player="messi" data-leading={leader === "messi"}>{format(messi)}</td>
        <th scope="row" className={styles.metric} dir="auto">
          <span>{row.label}</span>
          <span className={styles.balance} aria-hidden="true">{share !== null && <><span className={styles.messiShare} style={{ width: `${share}%` }}/><span className={styles.ronaldoShare} style={{ width: `${100 - share}%` }}/></>}</span>
        </th>
        <td className={styles.value} data-player="ronaldo" data-leading={leader === "ronaldo"}>{format(ronaldo)}</td>
      </tr>;
    })}</tbody>
  </table>;
}

function ArchiveNavigation({ items, current, panel = false }: { items: { slug: string; label: string }[]; current: string; panel?: boolean }) {
  const index = items.findIndex(item => item.slug === current);
  const previous = items[index - 1];
  const next = items[index + 1];
  return <nav className={`${styles.navigation}${panel ? ` ${styles.seasonNavigation}` : ""}`} aria-label="Explore nearby periods">
    {previous && <Link href={`/seasons/${previous.slug}`} rel="prev">{`Previous: ${previous.label}`}</Link>}
    <Link href="/seasons">All years &amp; seasons</Link>
    {next && <Link href={`/seasons/${next.slug}`} rel="next">{`Next: ${next.label}`}</Link>}
  </nav>;
}

export function CalendarSummary({ year, years, hasUpdates, inProgress }: { year: CalendarYear; years: CalendarYear[]; hasUpdates: boolean; inProgress: boolean }) {
  const fmt = (value: number) => value.toLocaleString("en-US");
  return <section className={styles.clubSummary} aria-labelledby="archive-summary-title" data-archive-summary data-calendar-summary>
    <header className={styles.seasonHeading}>
      <div>
        <span className={styles.seasonPeriod}>{year.year}</span>
        <h2 id="archive-summary-title">Calendar-year statistics</h2>
      </div>
      <div className={styles.seasonMeta}>
        {inProgress && <span className={styles.seasonStatus}>In progress</span>}
        <span className={styles.leaderKey}><span aria-hidden="true"><i/><i/></span>Leads this stat</span>
      </div>
    </header>
    <p className={styles.calendarIntro}>{`In ${year.year}, Messi recorded ${fmt(year.career.goals.messi)} goals and ${fmt(year.career.assists.messi)} assists in ${fmt(year.career.appearances.messi)} appearances; Ronaldo recorded ${fmt(year.career.goals.ronaldo)} goals and ${fmt(year.career.assists.ronaldo)} assists in ${fmt(year.career.appearances.ronaldo)} appearances.`}</p>
    <div className={styles.calendarGrid}>{(["career", "club", "international", "league"] as const).map((scope, index) => {
      const label = ["Club + country", "Club", "Country", "League"][index];
      return <section key={scope} className={styles.scopePanel} aria-labelledby={`calendar-summary-${scope}`}>
        <h3 id={`calendar-summary-${scope}`}>{label}</h3>
        <SummaryTable title={`${year.year} · ${label}`} rows={calendarSummaryRows(year[scope])} variant="panel" />
      </section>;
    })}</div>
    <ScoringAnalysis goals={year.career.goals} appearances={year.career.appearances} minutes={year.career.minutes} context={`${year.year} · ${"Club + country"}`} />
    <div className={styles.seasonNotes}>
      <div className={styles.sourceLine}>
        <span>Source: <Link href={year.source}>{`${year.year} calendar-year source`}</Link></span>
      </div>
      {hasUpdates && <p><Link href="/updates">Published match updates</Link></p>}
      <details>
        <summary>Source &amp; definition</summary>
        <p>League figures are part of club totals. Add club and country to obtain the overall total; do not add league figures again.</p>
        <p>— = no playing minutes for a rate · <Link href="/glossary">Football statistics glossary</Link></p>
      </details>
    </div>
    <dl className={`${styles.questions} ${styles.calendarQuestions}`} data-year-answers>
      {(["goals", "assists"] as const).map(metric => {
        const values = year.career[metric];
        const leader = values.messi > values.ronaldo ? "Messi" : "Ronaldo";
        const answer = values.messi === values.ronaldo
          ? (metric === "goals" ? `Both players scored ${fmt(values.messi)} goals in ${year.year}.` : `Both players provided ${fmt(values.messi)} assists in ${year.year}.`)
          : (metric === "goals" ? `${leader} scored more goals in ${year.year}: ${fmt(Math.max(values.messi, values.ronaldo))} compared with ${fmt(Math.min(values.messi, values.ronaldo))}.` : `${leader} provided more assists in ${year.year}: ${fmt(Math.max(values.messi, values.ronaldo))} compared with ${fmt(Math.min(values.messi, values.ronaldo))}.`);
        return <div key={metric}>
          <dt>{(metric === "goals" ? `Who scored more goals in ${year.year}?` : `Who provided more assists in ${year.year}?`)}</dt>
          <dd>{answer} Club + country. <a href={`#scope=career&metric=${metric}&per90=0`}>{metric === "goals" ? "Compare goals" : "Compare assists"}</a></dd>
        </div>;
      })}
    </dl>
    <ArchiveNavigation items={years.map(item => ({ slug: String(item.year), label: String(item.year) }))} current={String(year.year)} panel />
  </section>;
}

export function SeasonSummary({ season }: { season: SeasonRecord }) {
  return <section className={`${styles.summary} panel`} aria-labelledby="archive-summary-title" data-archive-summary>
    <h2 id="archive-summary-title">{`${season.label}: both competitions at a glance`}</h2>
    <div className={styles.grid}>
      <SummaryTable title={`${season.label} · ${"La Liga"}`} rows={seasonSummaryRows(season.league)} />
      <SummaryTable title={`${season.label} · ${"Champions League"}`} rows={seasonSummaryRows(season.ucl)} />
    </div>
    <p>League and Champions League figures are kept separate. Domestic cups, national-team games and other competitions are excluded. Champions League figures exclude qualifying rounds.</p>
    {(["league", "ucl"] as const).map(competition => <ScoringAnalysis key={competition}
      goals={{ messi: season[competition].messi.goals, ronaldo: season[competition].ronaldo.goals }}
      appearances={{ messi: season[competition].messi.appearances, ronaldo: season[competition].ronaldo.appearances }}
      context={`${season.label} · ${competition === "league" ? "La Liga" : "Champions League"}`} />)}
    <p>Source: the Turkish Football Federation’s July 2020 TamSaha comparison table. <a href={sources.liga.url}>Read the publication</a></p>
    <ArchiveNavigation items={seasons.map(item => ({ slug: item.slug, label: item.label }))} current={season.slug} />
  </section>;
}
