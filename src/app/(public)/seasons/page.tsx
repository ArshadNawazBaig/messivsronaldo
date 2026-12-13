import { PageIntro } from "@/components/rivalry-hero";
import { PageContext } from "@/components/page-context";
import { RelatedReading } from "@/components/related-reading";
import Link from "@/components/public-link";
import { CalendarExplorer } from "@/components/calendar-explorer";
import { CalendarYearNavigation } from "@/components/calendar-year-navigation";
import { ClubSeasonNavigation } from "@/components/club-season-navigation";
import { getPublishedData } from "@/lib/server-data";
import { seasons } from "@/lib/seasons";
import { pageMetadata } from "@/lib/site";
export async function generateMetadata() { return pageMetadata("Messi vs Ronaldo by Year: 2002–2026 Goals & Assists", "Compare Messi and Ronaldo by calendar year. Filter goals and assists by club, country or league, view per-90 rates and download a chart.", "/seasons"); }
export default async function SeasonsPage() {
    const { calendarYears } = await getPublishedData();
    return <div className="page-container inner-page">
        <PageContext path="/seasons" title="Messi vs Ronaldo by Year: 2002–2026 Goals &amp; Assists" kind="CollectionPage" players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/seasons", name: "Years & seasons" }]} />
        <PageIntro heading="Messi vs Ronaldo by Year: 2002–2026 Goals &amp; Assists"><p>From the first appearances to 2026. Explore goals, assists and scoring rates across 25 calendar years.</p></PageIntro>
        <CalendarExplorer />
        <CalendarYearNavigation years={calendarYears} />
        <div className="archive-link"><Link href="/compare-seasons#mode=year">Compare different calendar years</Link><Link href="/club-stats">All club seasons</Link></div>
        <ClubSeasonNavigation />
        <section className="prose panel"><h2>Explore their shared Spanish seasons</h2><p>The calendar-year explorer above includes every year through 2026. This separate archive compares the nine full club seasons in which both played in Spain.</p><div className="archive-link">{seasons.map(s => <Link href={`/seasons/${s.slug}`} key={s.slug}>{s.label}</Link>)}</div></section>
        <RelatedReading path="/seasons" />
    </div>;
}
