import { PageContext } from "@/components/page-context";
import { playerEntity } from "@/lib/page-semantics";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Trophy } from "lucide-react";
import { StatImageButton } from "@/components/admin-stat-export";
import { ClubBreakdown, teamTrophyTotals } from "@/components/expanded-details";
import Link from "@/components/public-link";
import { players, type PlayerId, type ScopeId } from "@/lib/data";
import { awardComparisons, awardsReviewed } from "@/lib/awards";
import { playerPortraits } from "@/lib/player-artwork";
import { getPublishedData } from "@/lib/server-data";
import { jsonLd, pageMetadata, siteUrl } from "@/lib/site";
import styles from "./profile.module.css";
import { PlayerCareerChart } from "@/components/record-charts";

export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ player: string }> }) {
  const { snapshotLabel } = await getPublishedData();
  const { player } = await params;
  if (player !== "messi" && player !== "ronaldo") return {};
  const p = players[player as PlayerId];
  return pageMetadata(`${p.name}: Goals, Stats & Awards — 2026`, `${p.name}'s sourced career statistics through ${snapshotLabel}, with Champions League and La Liga records and individual awards.`, `/players/${player}`);
}

const competitions: { scope: ScopeId; href: string }[] = [
  { scope: "club", href: "/compare#scope=club" },
  { scope: "international", href: "/international" },
  { scope: "champions-league", href: "/champions-league" },
  { scope: "la-liga", href: "/la-liga" },
  { scope: "world-cup", href: "/world-cup" },
];

export default async function PlayerPage({ params }: { params: Promise<{ player: string }> }) {
  const { scopes, snapshotLabel } = await getPublishedData();
  const { player } = await params;
  if (player !== "messi" && player !== "ronaldo") notFound();
  const p = players[player];
  const other = players[player === "messi" ? "ronaldo" : "messi"];
  const portrait = playerPortraits[player];
  const format = (value: number, decimals = 0) => value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const headlineMetrics = scopes.career.metrics.filter(metric => ["goals", "assists", "appearances"].includes(metric.id));
  const detailMetrics = scopes.career.metrics.filter(metric => ["minutes", "goals-per-game", "goals-per-90", "minutes-per-goal"].includes(metric.id));
  const sections = [
    { id: "career-stats", label: "Career overview", short: "Overview" },
    { id: "career-timeline", label: "Career timeline", short: "Timeline" },
    { id: "competition-records", label: "Competition records", short: "Records" },
    { id: "recognition", label: "Trophies & awards", short: "Awards" },
    { id: "club-records", label: "Club by club", short: "Clubs" },
  ];

  return <div className={`page-container inner-page ${styles.page}`} data-player={player}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", ...playerEntity(player, siteUrl), mainEntityOfPage: { "@id": `${siteUrl}/players/${player}#webpage` }, birthDate: p.born, nationality: { "@type": "Country", name: p.country }, image: `${siteUrl}${portrait.src}`, url: `${siteUrl}/players/${player}` }) }} />

    <div className={styles.profileNavigation}>
      <PageContext path={`/players/${player}`} title={p.name} players={[player]} mainEntityId={`${siteUrl}/players/${player}#person`} breadcrumbs={[{ path: "/", name: "Overview" }, { path: `/players/${player}`, name: p.name }]} />
      <Link className={styles.otherPlayer} href={`/players/${player === "messi" ? "ronaldo" : "messi"}`}>{other.name}<ArrowRight size={14} aria-hidden="true" /></Link>
    </div>

    <header className={styles.hero} id="page-introduction">
      <div className={styles.heroStage}>
        <div className={styles.portrait}>
          <span aria-hidden="true">{p.number}</span>
          <Image src={portrait.src} alt={portrait.alt} width={portrait.width} height={portrait.height} loading="eager" fetchPriority="high" quality={85} sizes="(max-width: 620px) 34vw, 206px" />
        </div>
        <div className={styles.heroCopy}>
          <div className={styles.nationality}><span className={`country-flag ${player}`} aria-hidden="true" />{`${p.countryCode} · PLAYER PROFILE`}</div>
          <h1 className={styles.name}><span>{player === "messi" ? "Lionel" : "Cristiano"} </span>{p.short}</h1>
          <p className={styles.biography}>{p.tagline}</p>
          <Link className={styles.compareButton} href="/compare">{`Compare with ${other.short}`}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className={styles.careerSummary}>
        <div className={styles.summaryLabel}><span>All-time career</span><span>Through {snapshotLabel}</span></div>
        <dl className={styles.summaryStats}>
          {headlineMetrics.map(metric => <div key={metric.id} data-summary-metric={metric.id}>
            <dt>{metric.label}<StatImageButton player={player} stat={{ title: metric.label, context: "Career · Club & country", values: metric.values, decimals: metric.decimals, note: metric.coverage }} /></dt><dd>{format(metric.values[player], metric.decimals)}</dd>
          </div>)}
        </dl>
      </div>
    </header>

    <nav className={styles.sectionNav} aria-label="Player profile sections">
      {sections.map(section => <a href={`#${section.id}`} key={section.id}>
        <span className={styles.fullLabel}>{section.label}</span>
        <span className={styles.shortLabel}>{section.short}</span>
      </a>)}
    </nav>

    <section id="career-stats" className={styles.section} aria-labelledby="career-heading">
      <div className={styles.sectionHeading}>
        <div><span className={styles.kicker}>Club + country</span><h2 id="career-heading">Career overview</h2></div>
      </div>
      <div className={styles.rateGrid}>
        {detailMetrics.map(metric => <div key={metric.id} data-metric={metric.id}><span>{metric.label}</span><strong>{format(metric.values[player], metric.decimals)}</strong><StatImageButton player={player} stat={{ title: metric.label, context: "Career · Club & country", values: metric.values, decimals: metric.decimals, lowerIsBetter: metric.lowerIsBetter, note: metric.coverage }} /></div>)}
      </div>
    </section>

    <div id="career-timeline" className={styles.section}><PlayerCareerChart player={player}/></div>
    <div className={styles.detailGrid}>
      <section id="competition-records" className={styles.section} aria-labelledby="competition-heading">
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>All-time stats</span><h2 id="competition-heading">Competition records</h2></div></div>
        <div className={styles.tableWrap}>
          <table className={styles.competitionTable}>
            <caption className="sr-only">{p.name} · Competition records</caption>
            <thead><tr><th scope="col">Scope</th><th scope="col">Goals</th><th scope="col">Assists</th><th scope="col">Appearances</th></tr></thead>
            <tbody>{competitions.map(({ scope: id, href }) => {
              const scope = scopes[id];
              const assists = scope.metrics.find(metric => metric.id === "assists")!;
              return <tr key={id} data-scope={id}>
                <th scope="row"><Link href={href}>{scope.shortLabel}<ArrowUpRight size={13} aria-hidden="true" /></Link><StatImageButton player={player} stats={scope.metrics.filter(metric => ["goals", "assists", "appearances"].includes(metric.id)).map(metric => ({ title: metric.label, context: scope.label, values: metric.values, note: metric.coverage }))} /></th>
                <td>{format(scope.goals[player])}</td><td>{format(assists.values[player])}</td><td>{format(scope.appearances[player])}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <p className={styles.tableNote}>These records overlap. Competition totals should not be added together.</p>
        <p className={styles.tableNote}>{`In UEFA’s Champions League main competition, ${p.short} recorded ${format(scopes["champions-league"].goals[player])} goals in ${format(scopes["champions-league"].appearances[player])} appearances. Qualifying rounds are excluded.`}</p>
      </section>

      <section id="recognition" className={styles.section} aria-labelledby="recognition-heading">
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>TEAM &amp; INDIVIDUAL HONOURS</span><h2 id="recognition-heading">Trophies &amp; awards</h2></div></div>
        <div className={styles.awardCard}>
          <div className={styles.awardTitle}><Trophy size={24} aria-hidden="true" /><h3>Ballon d’Or</h3></div>
          <strong className={styles.awardCount}>{format(p.awards.length)}</strong>
          <ul className={styles.awardYears} aria-label="Ballon d’Or wins">{p.awards.map(year => <li key={year}>{year}</li>)}</ul>
          <p>Men’s Ballon d’Or and FIFA Ballon d’Or wins through the latest completed edition, 2025. These are individual awards, not team trophies. No Ballon d’Or was awarded in 2020.</p>
          <div className={styles.awardActions}><Link href="/ballon-dor">Explore the honours<ArrowUpRight size={15} aria-hidden="true" /></Link><StatImageButton player={player} stat={{ title: "Ballon d’Or", context: awardComparisons["ballon-dor"].context, values: { messi: players.messi.awards.length, ronaldo: players.ronaldo.awards.length }, date: awardsReviewed, note: awardComparisons["ballon-dor"].note }} /></div>
        </div>
        <div className={styles.trophySummary}>
          <Link href="/honours"><span>Overall trophies<ArrowUpRight size={14} aria-hidden="true" /></span><strong>{format(teamTrophyTotals[player])}</strong></Link>
          <p>Overall totals include every team honour listed, including youth/Olympic titles and the MLS conference championship. Individual awards are separate.</p>
          <StatImageButton player={player} stat={{ title: "Overall trophies", context: "Club & country · Team honours", values: teamTrophyTotals, date: "2026-09-21", note: "Includes youth/Olympic titles and MLS conference championship. Individual awards excluded." }} />
        </div>
      </section>
    </div>

    <div id="club-records" className={`${styles.section} ${styles.clubs}`}><ClubBreakdown only={player} /></div>

    <aside className={styles.methodology}>
      <div><h2>Read the numbers with their date</h2><p>{`The career figures on this page were updated through ${snapshotLabel}. They are a dated release and do not refresh during a match. See the methodology for the counting rules, coverage gaps and supporting sources.`}</p></div>
      <Link href="/methodology">Sources &amp; methodology<ArrowRight size={16} aria-hidden="true" /></Link>
    </aside>
  </div>;
}
