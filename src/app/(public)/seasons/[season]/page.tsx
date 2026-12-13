import { PageIntro } from "@/components/rivalry-hero";
import { CalendarSummary, SeasonSummary } from "@/components/archive-summary";
import { PageContext } from "@/components/page-context";
import { RelatedReading } from "@/components/related-reading";
import { notFound } from "next/navigation";
import { PeriodReading, CalendarScopeReading, CompetitionScopeReading } from "@/components/period-reading";
import { SeasonExplorer } from "@/components/season-explorer";
import { CalendarExplorer } from "@/components/calendar-explorer";
import { CalendarYearNavigation } from "@/components/calendar-year-navigation";
import { calendarYearDescription, calendarYearTitle } from "@/lib/archive-summary";
import { getPublishedData } from "@/lib/server-data";
import { calendarYears } from "@/lib/data";
import { clubSeasons } from "@/lib/club-seasons";
import { competitionTitle, competitionDescription, seasons } from "@/lib/seasons";
import { missingPageMetadata, pageMetadata } from "@/lib/site";
import Link from "@/components/public-link";
// Future years added through publication can still render on demand.
export function generateStaticParams() {
    return [
        ...calendarYears.map(({ year }) => ({ season: String(year) })),
        ...seasons.map(({ slug }) => ({ season: slug })),
    ];
}
export async function generateMetadata({ params }: {
    params: Promise<{
        season: string;
    }>;
}) {
    const { calendarYears, snapshotDate, snapshotLabel } = await getPublishedData();
    const { season } = await params;
    const year = calendarYears.find(y => String(y.year) === season);
    if (year) {
        const { comparison, coverage } = calendarYearDescription(year, snapshotDate, snapshotLabel);
        return pageMetadata(calendarYearTitle(year.year), `${comparison} ${coverage}`, `/seasons/${season}`);
    }
    const item = seasons.find(s => s.slug === season);
    return item ? pageMetadata(competitionTitle(item), competitionDescription(item), `/seasons/${season}`) : missingPageMetadata;
}
export default async function SeasonPage({ params }: {
    params: Promise<{
        season: string;
    }>;
}) {
    const { calendarYears, snapshotLabel, snapshotDate, coverageNote } = await getPublishedData();
    const { season } = await params;
    const year = calendarYears.find(y => String(y.year) === season);
    if (year) {
        const { comparison, coverage } = calendarYearDescription(year, snapshotDate, snapshotLabel);
        const title = calendarYearTitle(year.year);
        return <div className="page-container inner-page">
            <PageContext path={`/seasons/${season}`} title={title} description={`${comparison} ${coverage}`} players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/seasons", name: "Years & seasons" }, { path: `/seasons/${season}`, name: String(year.year) }]} />
            <PageIntro heading={title}><p>{comparison} {year.year === Number(snapshotDate.slice(0, 4)) ? "Year in progress." : "A full January-to-December comparison."}</p></PageIntro>
            <CalendarExplorer selected={season}/>
            <CalendarSummary year={year} years={calendarYears} hasUpdates={Boolean(coverageNote)} inProgress={year.year === Number(snapshotDate.slice(0, 4))} />
            <CalendarScopeReading year={year} />
            <PeriodReading sample={year.career} previous={calendarYears.find(item => item.year === year.year - 1)?.career} period={String(year.year)} incomplete={year.year === Number(snapshotDate.slice(0, 4))} />
            <section className="panel prose">
              <h2>Club seasons in {year.year}</h2>
              <p>Explore the club campaigns that overlap this calendar year. These totals exclude international matches.</p>
              <div className="archive-link">
                {clubSeasons.filter(s => s.slug.split("-").includes(season)).map(s =>
                  <Link key={s.slug} href={`/club-stats/${s.slug}`}>{s.label} club goals and assists</Link>
                )}
                <Link href={`/match-history#year=${season}`}>See matches from {season}</Link>
                <Link href={`/compare-seasons#mode=year&messi=${season}&ronaldo=${season}`}>Compare {season} with another year</Link>
              </div>
            </section>
            <CalendarYearNavigation years={calendarYears} selected={year.year} />
            <RelatedReading path={`/seasons/${season}`} />
        </div>;
    }
    const item = seasons.find(s => s.slug === season);
    if (!item)
        notFound();
    const fullSeason = `${season.slice(0, 4)}-${Number(season.slice(0, 4)) + 1}`;
    return <div className="page-container inner-page"><PageContext path={`/seasons/${season}`} title={competitionTitle(item)} description={competitionDescription(item)} players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/seasons", name: "Years & seasons" }, { path: `/seasons/${season}`, name: item.label }]} /><PageIntro heading={competitionTitle(item)}><p>{competitionDescription(item)}</p><div className="archive-link"><Link href={`/club-stats/${fullSeason}`}>{item.label} stats across all club competitions</Link></div></PageIntro><SeasonExplorer selected={season}/><SeasonSummary season={item} /><CompetitionScopeReading season={item} /><RelatedReading path={`/seasons/${season}`} /></div>;
}
