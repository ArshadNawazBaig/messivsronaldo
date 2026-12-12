import { notFound } from "next/navigation";
import { SummaryTable } from "@/components/archive-summary";
import { ScoringAnalysis } from "@/components/scoring-analysis";
import { PeriodReading } from "@/components/period-reading";
import { clubSeasonNotes } from "@/lib/period-analysis";
import { ClubSeasonChart } from "@/components/record-charts";
import { ClubSeasonNavigation } from "@/components/club-season-navigation";
import { EarlySeasonComparison } from "@/components/early-season-comparison";
import Link from "@/components/public-link";
import { PageContext } from "@/components/page-context";
import { PlayerMatchup } from "@/components/player-matchup";
import { clubSeasons, clubSeasonReviewDate, clubSeasonTitle, clubSeasonDescription, clubSeasonRows } from "@/lib/club-seasons";
import { formatDate } from "@/lib/calendar";
import { pageMetadata } from "@/lib/site";
import styles from "@/components/archive-summary.module.css";

type Props = { params: Promise<{ season: string }> };
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Props) {
  const { season: slug } = await params;
  const season = clubSeasons.find(item => item.slug === slug);
  if (!season) return {};

  const cutoff = `In progress; source reviewed ${formatDate(clubSeasonReviewDate(season))!}.`;
  return pageMetadata(clubSeasonTitle(season), `${clubSeasonDescription(season)}${season.inProgress ? ` ${cutoff}` : ""}`, `/club-stats/${slug}`);
}

export default async function ClubSeasonPage({ params }: Props) {
  const { season: slug } = await params;
  const season = clubSeasons.find(item => item.slug === slug);
  if (!season) notFound();

  const title = clubSeasonTitle(season);
  const reviewed = formatDate(clubSeasonReviewDate(season))!;
  const description = `${clubSeasonDescription(season)}${season.inProgress ? ` In progress; source reviewed ${reviewed}.` : ""}`;
  const index = clubSeasons.indexOf(season);
  const previous = clubSeasons[index - 1];
  const next = clubSeasons[index + 1];
  const startYear = Number(slug.slice(0, 4));
  const historicalSlug = `${startYear}-${String(startYear + 1).slice(2)}`;
  const fmt = (value: number) => value.toLocaleString("en-US");
  return <div className="page-container inner-page">
    <PageContext path={`/club-stats/${slug}`} title={title} description={description} players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/club-stats", name: "Club seasons" }, { path: `/club-stats/${slug}`, name: season.label }]} />
    <div className="page-intro inner-intro"><div>
      <span className="eyebrow">CLUB SEASON IN FOCUS</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {slug === "2008-2009" && <p><Link href="#ronaldo-2008-messi-2009">Ronaldo 2008 vs Messi 2009: comparing different seasons</Link></p>}
      {season.alignedPeriod && <p>Messi’s club figures cover the same period as Ronaldo’s season. This is not a complete MLS calendar season.</p>}
    </div></div>
    <PlayerMatchup values={season.stats.goals} label="Goals" accessibleLabel="goals" context={`${season.label} · ${"All club competitions"}`} details={{
      messi: `${fmt(season.stats.appearances.messi)} appearances · ${fmt(season.stats.minutes.messi)} minutes`,
      ronaldo: `${fmt(season.stats.appearances.ronaldo)} appearances · ${fmt(season.stats.minutes.ronaldo)} minutes`,
    }} exportData={{ title: "Club season goals", context: `${season.label} · All club competitions`, note: `Source reviewed ${clubSeasonReviewDate(season)}${season.inProgress ? " · Incomplete season" : ""}${season.alignedPeriod ? " · Messi in the same period as Ronaldo's season" : ""}` }} />
    <section className={styles.clubSummary} aria-labelledby="club-season-summary" data-club-season-summary>
      <header className={styles.seasonHeading}>
        <div>
          <span className={styles.seasonPeriod}>{season.label}</span>
          <h2 id="club-season-summary">Season statistics</h2>
          <p>All club competitions</p>
        </div>
        <div className={styles.seasonMeta}>
          {season.inProgress && <span className={styles.seasonStatus}>In progress</span>}
          <span className={styles.leaderKey}><span aria-hidden="true"><i/><i/></span>Leads this stat</span>
        </div>
      </header>
      <SummaryTable title={`${season.label} · ${"All club competitions"}`} rows={clubSeasonRows(season)} variant="panel" />
      <ScoringAnalysis goals={season.stats.goals} appearances={season.stats.appearances} minutes={season.stats.minutes} context={`${season.label} · ${"All club competitions"}`} />
      <div className={styles.seasonNotes}>
        <div className={styles.sourceLine}>
          <span>Source: <a href={season.source}>{`${season.label} club-season source`}</a></span>
          <span>{`Source reviewed ${reviewed}.`}</span>
        </div>
        {season.inProgress && <p>This season is incomplete. Figures are a reviewed snapshot and do not update automatically.</p>}
        {season.updates && <p>{`Season totals include the reviewed ${formatDate(season.updates.baselineThrough)!} snapshot plus verified club matches through ${formatDate(season.updates.through)!}. See the public update log for those additions.`} <Link href="/updates">Published match updates</Link></p>}
        <details>
          <summary>Source &amp; definition</summary>
          <p>Club competitions only. National-team matches and club friendlies are excluded.</p>
          <p>These figures describe one club season, not the sum of two calendar years. Assists follow the linked source’s definitions. A dash means the rate has no valid denominator.</p>
          <p>Lower minutes per goal is better</p>
        </details>
      </div>
      <nav className={`${styles.navigation} ${styles.seasonNavigation}`} aria-label="Explore nearby periods">
        {previous && <Link href={`/club-stats/${previous.slug}`} rel="prev">{`Previous: ${previous.label}`}</Link>}
        <Link href="/club-stats">All club seasons</Link>
        {next && <Link href={`/club-stats/${next.slug}`} rel="next">{`Next: ${next.label}`}</Link>}
      </nav>
    </section>
    {slug === "2008-2009" && <EarlySeasonComparison />}
    <PeriodReading sample={season.stats} previous={previous?.alignedPeriod === season.alignedPeriod ? previous?.stats : undefined} note={clubSeasonNotes[slug]} source={season.source} period={season.label} incomplete={season.inProgress} />
    <ClubSeasonChart selected={slug} />
    <ClubSeasonNavigation selected={slug} />
    <section className="prose panel"><h2>Calendar years &amp; competition breakdowns</h2>
      <p>Calendar years run from January to December. Explore either year separately for club and country totals.</p>
      <div className="archive-link">
        <Link href={`/seasons/${startYear}`}>{startYear}</Link>
        {startYear < 2026 && <Link href={`/seasons/${startYear + 1}`}>{startYear + 1}</Link>}
        {startYear >= 2009 && startYear <= 2017 && <Link href={`/seasons/${historicalSlug}`}>La Liga &amp; Champions League</Link>}
        <Link href="/methodology">Sources &amp; methodology</Link>
      </div>
    </section>
  </div>;
}
