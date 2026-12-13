import { ArrowUpRight } from "lucide-react";
import { clubSeasons, shortSeason } from "@/lib/club-seasons";
import type { CalendarYear } from "@/lib/published-data";
import Link from "./public-link";
import styles from "./classic-comparisons.module.css";

export function ClassicComparisons({ years }: { years: CalendarYear[] }) {
  const records = [
    ...years.filter(({ year }) => [2016, 2018, 2020].includes(year)).map(({ year, career }) => ({
      label: String(year), scope: "Club + country", path: `/seasons/${year}`, goals: career.goals,
    })),
    ...clubSeasons.filter(({ slug }) => ["2010-2011", "2017-2018"].includes(slug)).map(({ slug, stats }) => ({
      label: shortSeason(slug), scope: "All club competitions", path: `/club-stats/${slug}`, goals: stats.goals,
    })),
  ];
  return <section aria-labelledby="classic-comparisons">
    <div className="section-title-row">
      <h2 id="classic-comparisons">Classic comparisons</h2>
      <Link className="text-link" href="/compare-seasons">Pick two seasons <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <div className={styles.list}>
      <div className={styles.row} aria-hidden="true">
        <span>Period</span><span>Messi goals</span><span>Ronaldo goals</span>
      </div>
      {records.map(({ path, label, scope, goals }) => <Link key={path} href={path} className={styles.row}>
        <span><strong>{label}</strong> <small>{scope}</small><span className="sr-only"> goals and assists</span></span>
        <b className="messi-text"><span className="sr-only">Messi goals </span>{goals.messi}</b>
        <b className="ronaldo-text"><span className="sr-only">Ronaldo goals </span>{goals.ronaldo}</b>
        <ArrowUpRight size={17} aria-hidden="true"/>
      </Link>)}
    </div>
  </section>;
}
