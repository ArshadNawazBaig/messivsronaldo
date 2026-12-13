import { Fragment } from "react";
import { getArticleNavigation } from "@/lib/blog/server";
import { StatImageButton } from "@/components/admin-stat-export";
import Link from "@/components/public-link";
import { Star } from "lucide-react";
import { awardsReviewed, awardComparisons, awardRows, awardTotals, honoursNavigation, type AwardSlug } from "@/lib/awards";
import { teamHonoursDate, teamTrophyTotals, trophyRows } from "@/lib/team-honours";
import { ComparisonStatRow, ComparisonTableFrame, LeaderKey } from "./comparison-table";
import { FeaturedStat } from "./comparison-card";
import { AwardChart } from "./award-chart";
import { InteractiveChart } from "./interactive-chart";
import styles from "./award-comparison.module.css";

export function HonoursNavigation({ current }: { current: string }) {
  return <nav className={styles.navigation} aria-label="Trophies &amp; awards">
    {honoursNavigation.map(item => <Link key={item.href} href={item.href} aria-current={item.href === `/${current}` ? "page" : undefined}>{item.label}</Link>)}
  </nav>;
}

export function TeamHonours() {
  return (
    <section className={`panel ${styles.cabinet}`} aria-labelledby="trophy-cabinet-title">
      <div className="panel-heading">
        <div>
          <span className="section-kicker">TEAM HONOURS</span>
          <h2 id="trophy-cabinet-title">The trophy cabinet</h2>
        </div>
        <label className={styles.notesToggle}>
          Show notes
          <input type="checkbox" role="switch" aria-controls="trophy-breakdown" />
        </label>
      </div>
      <ComparisonTableFrame
        className={`year-table trophy-table ${styles.honours}`}
        title="Team honours by category, including participation and counting notes."
        heading="Competition"
      >
        <tbody id="trophy-breakdown">
          {trophyRows.map((row, index) => {
            const values = { messi: row.messi, ronaldo: row.ronaldo };
            const headerId = `trophy-${index}`;
            const action = <StatImageButton stat={{
              title: row.label, context: "Team honours · Through September 2026",
              values, date: teamHonoursDate, note: row.note,
            }} />;
            return (
              <Fragment key={row.label}>
                <ComparisonStatRow headerId={headerId} row={{ label: row.label, values, action }} />
                <tr className={styles.note}><td headers={headerId} colSpan={3}>{row.note}</td></tr>
              </Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <ComparisonStatRow row={{
            label: "Overall trophies",
            values: teamTrophyTotals,
            action: <StatImageButton stat={{
              title: "Overall trophies", context: "Club & country · Team honours", values: teamTrophyTotals,
              date: teamHonoursDate, note: "Includes youth/Olympic titles and MLS conference championship. Individual awards excluded.",
            }} />,
          }} />
        </tfoot>
      </ComparisonTableFrame>
      <div className="stats-footnote">
        <span>Overall totals include every team honour listed, including youth/Olympic titles and the MLS conference championship. Individual awards are separate.</span>
        <Link href="/methodology">How we count trophies</Link>
      </div>
    </section>
  );
}

function EditionResult({ won }: { won: boolean }) {
  return won ? (
    <span className={styles.winner}>
      <Star size={14} fill="currentColor" aria-hidden="true" />
      Winner
    </span>
  ) : (
    <span className={styles.missed}>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Did not win</span>
    </span>
  );
}

function AwardTable({ slug, rows }: { slug: AwardSlug; rows: ReturnType<typeof awardRows> }) {
  const award = awardComparisons[slug];
  const totals = awardTotals(slug);
  const stat = { title: award.cardLabel, context: award.context, note: award.note, date: awardsReviewed };
  return (
    <section className={`panel ${styles.awardPanel}`}>
      <div className="panel-heading">
        <div>
          <span className="section-kicker">{award.context}</span>
          <h2>{award.wins ? "Winning editions" : "Covered match awards"}</h2>
        </div>
        {!award.wins && <LeaderKey />}
      </div>
      <ComparisonTableFrame
        title={award.description}
        className={`year-table ${styles.honours}`}
        heading={award.wins ? "Award edition" : "Statistic"}
      >
        <tbody>
          {rows.map(({ label, values, percent }) => {
            const unit = percent ? "%" : "";
            const action = <StatImageButton stat={{
              ...stat, values, unit,
              title: award.wins ? award.cardLabel : label,
              context: award.wins ? `${award.context} · ${label}` : award.context,
            }} />;
            return award.wins ? (
              <tr key={label} className={styles.edition}>
                <td data-player="messi"><EditionResult won={values.messi > 0} /></td>
                <th scope="row">{label}{action}</th>
                <td data-player="ronaldo"><EditionResult won={values.ronaldo > 0} /></td>
              </tr>
            ) : <ComparisonStatRow key={label} row={{ label, values, unit, action }} />;
          })}
        </tbody>
        {award.wins && (
          <tfoot>
            <ComparisonStatRow row={{
              label: "Total awards", values: totals, action: <StatImageButton stat={{ ...stat, values: totals }} />,
            }} />
          </tfoot>
        )}
      </ComparisonTableFrame>
    </section>
  );
}

export async function AwardComparison({ slug }: { slug: AwardSlug }) {
  const award = awardComparisons[slug];
  const articleAvailable = (await getArticleNavigation()).some(article => article.slug === "ballon-dor-2026-contenders-stats");
  const rows = awardRows(slug);
  const running = { messi: 0, ronaldo: 0 };
  const chartRecords = [...rows].reverse().map(row => {
    running.messi += row.values.messi; running.ronaldo += row.values.ronaldo;
    return { id: row.label, label: row.label, values: { annual: row.values, cumulative: { ...running } }, note: "Only editions won by either player are shown." };
  });
  return <section className={styles.comparison} aria-label={award.label}>
    {slug === "ballon-dor" && articleAvailable && <Link className="text-link" href="/insights/ballon-dor-2026-contenders-stats">Ballon d’Or 2026: contenders, stats and voting guide</Link>}
    <FeaturedStat stat={{ values:awardTotals(slug), title: award.cardLabel, context: award.context, date: awardsReviewed, note: award.note }} />
    <div className={styles.coverage}><span className="section-kicker">Comparison scope</span><p>{award.note}</p></div>
    {slug !== "ballon-dor" && <InteractiveChart exportTitle={award.label} exportNote={award.note} title={award.wins ? "Winning editions" : award.label}
      metrics={award.wins ? [{ id: "cumulative", label: "Cumulative" }, { id: "annual", label: "Annual totals" }] : rows.map((row, index) => ({ id: String(index), label: row.label, unit: row.percent ? "%" : undefined }))}
      records={award.wins ? chartRecords : [{ id: slug, label: award.context, values: Object.fromEntries(rows.map((row, index) => [String(index), row.values])) }]} />}
    <AwardTable slug={slug} rows={rows} />
    {slug === "ballon-dor" && <AwardChart full />}
  </section>;
}
