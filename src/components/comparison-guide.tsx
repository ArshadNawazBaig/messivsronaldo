import Link from "@/components/public-link";
import { getPublishedData } from "@/lib/server-data";
import { comparisonDataset } from "@/lib/comparison-schema";
import { jsonLd, siteUrl } from "@/lib/site";
import { awardComparisons, awardTotals } from "@/lib/awards";
import type { ScopeId } from "@/lib/football";
import styles from "./comparison-guide.module.css";
import { formatDate } from "@/lib/calendar";
import { ChevronDown } from "lucide-react";
export async function ComparisonGuide() {
    const data = await getPublishedData();
    const { scopes, snapshotLabel, snapshotDate } = data;
    const goals = scopes.career.goals;
    const assists = scopes.career.metrics.find(metric => metric.id === "assists")!.values;
    const records: { scope: ScopeId; metric: string; label: string; href: string }[] = [
      { scope: "career", metric: "goals", label: "Career goals", href: "/goals" },
      { scope: "career", metric: "assists", label: "Career assists", href: "/assists" },
      { scope: "career", metric: "goals-per-game", label: "Career goals per appearance", href: "/scoring-calculator" },
      { scope: "champions-league", metric: "goals", label: "Champions League goals", href: "/champions-league" },
      { scope: "world-cup", metric: "goals", label: "World Cup goals", href: "/world-cup" },
    ];
    const rows = records.flatMap(record => {
      const scope = scopes[record.scope];
      const metric = scope.metrics.find(item => item.id === record.metric);
      return metric ? [{ ...record, metric, date: metric.updatedThrough ?? scope.updatedThrough }] : [];
    });
    const awards = awardTotals("ballon-dor");
    const rate = scopes.career.metrics.find(metric => metric.id === "goals-per-game");
    const format = (value: number, decimals = 0) => value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return <section className="comparison-guide prose panel" id="career-comparison-guide" aria-labelledby="comparison-guide-title" data-home-comparison-guide>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(comparisonDataset(data, "career", "/", siteUrl)) }}/>
    <span className="section-kicker">THE COMPARISON, IN CONTEXT</span>
    <h2 id="comparison-guide-title">Ronaldo vs Messi: how do their records compare?</h2>
    <p>Compare Lionel Messi and Cristiano Ronaldo across their careers, clubs and national teams. The published figures below run through <time dateTime={snapshotDate}>{snapshotLabel}</time>. Each competition has its own boundary and supporting sources.</p>
    <div className={styles.columns}><div>
    <table className={styles.table}>
      <caption>Messi vs Ronaldo: key career and competition records</caption>
      <thead><tr><th scope="col">Record</th><th scope="col">Messi</th><th scope="col">Ronaldo</th></tr></thead>
      <tbody>
        {rows.map(row => <tr key={row.label}>
          <th scope="row"><Link href={row.href}>{row.label}</Link><span className={styles.coverage}>Data cutoff: <time dateTime={row.date}>{formatDate(row.date) ?? row.date}</time></span></th>
          <td>{format(row.metric.values.messi, row.metric.decimals)}</td><td>{format(row.metric.values.ronaldo, row.metric.decimals)}</td>
        </tr>)}
        <tr><th scope="row"><Link href="/ballon-dor">Ballon d’Or awards</Link><span className={styles.coverage}>{awardComparisons["ballon-dor"].context}</span></th><td>{format(awards.messi)}</td><td>{format(awards.ronaldo)}</td></tr>
      </tbody>
    </table>
    <p className={styles.note}>Competition totals are part of career totals; these rows should not be added together. <Link href="/methodology">Sources &amp; counting rules</Link> · <Link href="/updates">Public update log</Link></p>
    </div><div className={styles.questions}>
    <details><summary><h3>Who has scored more career goals?</h3><ChevronDown size={17} aria-hidden="true"/></summary>
    <p>{`Messi has ${goals.messi.toLocaleString("en-US")} career goals and Ronaldo has ${goals.ronaldo.toLocaleString("en-US")}. These totals include senior competitive club matches and recognized senior internationals. Club friendlies, youth matches and penalty shootouts are excluded. `}<Link href="/goals">Explore the full goals comparison</Link>.</p>
    {rate && <p>{`Messi averages ${format(rate.values.messi, rate.decimals)} goals per appearance; Ronaldo averages ${format(rate.values.ronaldo, rate.decimals)}. This adjusts for match count, but not minutes played, opposition or role.`} <Link href="/scoring-calculator">Open the calculator</Link>.</p>}
    </details>
    <details><summary><h3>How do their assists compare?</h3><ChevronDown size={17} aria-hidden="true"/></summary>
    <p>{`The career comparison records ${assists.messi} assists for Messi and ${assists.ronaldo} for Ronaldo. Assist definitions differ between providers, so compare totals using the same source and scope. `}<Link href="/assists">See assists, goal contributions and counting rules</Link>.</p>
    </details>
    <details><summary><h3>How are team trophies and individual awards counted?</h3><ChevronDown size={17} aria-hidden="true"/></summary>
    <p>Team trophies are listed by competition, with youth, Olympic and conference titles identified. Ballon d’Or awards are shown separately. <Link href="/honours">Compare the complete trophy cabinet</Link>.</p>
    </details>
    <details><summary><h3>Does a higher total settle who is better?</h3><ChevronDown size={17} aria-hidden="true"/></summary>
    <p>A total answers one question. Playing time, competition, role and the length of each career add context. Use total goals alongside appearances and per-90 rates, or explore <Link href="/head-to-head">matches in which both players appeared</Link>. Our <Link href="/methodology">methodology</Link> explains the limits and sources.</p>
    </details>
    </div></div>
  </section>;
}
