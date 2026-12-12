import { getPublishedArticles } from "@/lib/blog/server";
import { StatImageButton } from "@/components/admin-stat-export";
import Link from "@/components/public-link";
import { ArrowUpRight, Star } from "lucide-react";
import { awardsReviewed, awardComparisons, awardRows, awardTotals, honoursNavigation, type AwardSlug } from "@/lib/awards";
import { PlayerMatchup } from "./player-matchup";
import { AwardChart } from "./award-chart";
import { InteractiveChart } from "./interactive-chart";
import styles from "./award-comparison.module.css";

export function HonoursNavigation({ current }: { current: string }) {
  return <nav className={styles.navigation} aria-label="Trophies &amp; awards">
    {honoursNavigation.map(item => <Link key={item.href} href={item.href} aria-current={item.href === `/${current}` ? "page" : undefined}>{item.label}</Link>)}
  </nav>;
}

export async function AwardComparison({ slug }: { slug: AwardSlug }) {
  const award = awardComparisons[slug];
  const articleAvailable = (await getPublishedArticles()).some(article => article.slug === "ballon-dor-2026-contenders-stats");
  const rows = awardRows(slug);
  const running = { messi: 0, ronaldo: 0 };
  const chartRecords = [...rows].reverse().map(row => {
    running.messi += row.values.messi; running.ronaldo += row.values.ronaldo;
    return { id: row.label, label: row.label, values: { annual: row.values, cumulative: { ...running } }, note: "Only editions won by either player are shown." };
  });
  return <section className={styles.comparison} aria-label={award.label}>
    {slug === "ballon-dor" && articleAvailable && <Link className="text-link" href="/insights/ballon-dor-2026-contenders-stats">Ballon d’Or 2026: contenders, stats and voting guide<ArrowUpRight size={16} aria-hidden="true"/></Link>}
    <PlayerMatchup values={awardTotals(slug)} label={award.cardLabel} accessibleLabel={award.cardLabel} context={award.context} exportData={{ title: award.cardLabel, context: award.context, date: awardsReviewed, note: award.note }} />
    <div className={styles.coverage}><span className="section-kicker">Comparison scope</span><p>{award.note}</p></div>
    {slug !== "ballon-dor" && <InteractiveChart title={award.wins ? "Winning editions" : award.label}
      metrics={award.wins ? [{ id: "cumulative", label: "Cumulative" }, { id: "annual", label: "Annual totals" }] : rows.map((row, index) => ({ id: String(index), label: row.label, unit: row.percent ? "%" : undefined }))}
      records={award.wins ? chartRecords : [{ id: slug, label: award.context, values: Object.fromEntries(rows.map((row, index) => [String(index), row.values])) }]}
      source={award.sources[0].url} sourceLabel={award.sources[0].name} />}
    <section className="panel">
      <div className="panel-heading"><div><span className="section-kicker">{award.context}</span><h2>{award.wins ? "Winning editions" : "Covered match awards"}</h2></div></div>
      <div className={`year-table-wrap ${styles.tableWrap}`} role="region" aria-label={award.label} tabIndex={0}>
        <table className={`year-table ${styles.table}`}>
          <caption className="sr-only">{award.description}</caption>
          <thead><tr><th scope="col">{award.wins ? "Award edition" : "Statistic"}</th><th scope="col">Messi</th><th scope="col">Ronaldo</th></tr></thead>
          <tbody>{awardRows(slug).map(row => <tr key={row.label}>
            <th scope="row">{row.label}<StatImageButton stat={{ title: award.wins ? award.cardLabel : row.label, context: award.wins ? `${award.context} · ${row.label}` : award.context, values: row.values, unit: row.percent ? "%" : "", note: award.note, date: awardsReviewed }}/></th>
            {(["messi", "ronaldo"] as const).map(player => {
              const value = row.values[player];
              const other = row.values[player === "messi" ? "ronaldo" : "messi"];
              return <td key={player} className={`${player}-text`}><span className={styles.value}>
                {row.percent ? new Intl.NumberFormat("en-US", { style: "percent" }).format(value / 100) : value}
                {value >= other && <span className="leader-mark" role="img" aria-label={value === other ? "Both starred = tied" : "Leads this stat"}><Star size={14} fill="currentColor" aria-hidden="true" /></span>}
              </span></td>;
            })}
          </tr>)}</tbody>
          {award.wins && <tfoot><tr><th scope="row">Total awards<StatImageButton stat={{ title: award.cardLabel, context: award.context, values: awardTotals(slug), note: award.note, date: awardsReviewed }}/></th><td className="messi-text">{awardTotals(slug).messi}</td><td className="ronaldo-text">{awardTotals(slug).ronaldo}</td></tr></tfoot>}
        </table>
      </div>
      <div className={`stats-footnote ${styles.sources}`}><span>Sources &amp; counting rules</span><div>{award.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.name}<ArrowUpRight size={13} aria-hidden="true" /></a>)}</div></div>
    </section>
    {slug === "ballon-dor" && <AwardChart full />}
  </section>;
}
