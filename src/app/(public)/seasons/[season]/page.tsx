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
import { seasons } from "@/lib/seasons";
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
    return item ? pageMetadata(`Messi vs Ronaldo ${item.label}: Goals & Scoring Rates`, `In La Liga ${item.label}, Messi scored ${item.league.messi.goals} goals and Ronaldo scored ${item.league.ronaldo.goals}. Compare league and Champions League figures with sources.`, `/seasons/${season}`) : missingPageMetadata;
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
            <PeriodReading sample={year.career} previous={calendarYears.find(item => item.year === year.year - 1)?.career} source={year.source} period={String(year.year)} incomplete={year.year === Number(snapshotDate.slice(0, 4))} />
            <CalendarYearNavigation years={calendarYears} selected={year.year} />
            <RelatedReading path={`/seasons/${season}`} />
        </div>;
    }
    const item = seasons.find(s => s.slug === season);
    if (!item)
        notFound();
    const fullSeason = `${season.slice(0, 4)}-${Number(season.slice(0, 4)) + 1}`;
    return <div className="page-container inner-page"><PageContext path={`/seasons/${season}`} title={`Messi vs Ronaldo ${item.label}: Goals & Scoring Rates`} players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/seasons", name: "Years & seasons" }, { path: `/seasons/${season}`, name: item.label }]} /><PageIntro heading={`Messi vs Ronaldo, ${item.label}.`}><p>A closer look at their league and Champions League campaigns, with the competition boundaries kept clear.</p><div className="archive-link"><Link href={`/club-stats/${fullSeason}`}>All club competitions</Link></div></PageIntro><SeasonExplorer selected={season}/><SeasonSummary season={item} /><CompetitionScopeReading season={item} /><RelatedReading path={`/seasons/${season}`} /></div>;
}
