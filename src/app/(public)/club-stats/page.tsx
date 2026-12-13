import { PageIntro } from "@/components/rivalry-hero";
import { ClubSeasonNavigation } from "@/components/club-season-navigation";
import { ClubSeasonChart } from "@/components/record-charts";
import { PeriodComparisonTable } from "@/components/period-comparison-table";
import Link from "@/components/public-link";
import { PageContext } from "@/components/page-context";
import { clubSeasons } from "@/lib/club-seasons";
import { pageMetadata } from "@/lib/site";

const title = "Messi vs Ronaldo by Club Season – Goals, Assists & Stats";
const description = "Compare Messi and Ronaldo across all club competitions from 2002/03 to 2026/27. Explore goals, assists and goals per 90 by season.";
export async function generateMetadata() { return pageMetadata(title, description, "/club-stats"); }

export default function ClubSeasonsPage() {
  return <div className="page-container inner-page">
    <PageContext path="/club-stats" title={title} description={description} kind="CollectionPage" players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/club-stats", name: "Club seasons" }]} />
    <PageIntro heading={title}><p>{description}</p></PageIntro>
    <div className="archive-link"><Link href="/compare-seasons">Compare two different club seasons</Link></div>
    <ClubSeasonNavigation />
    <ClubSeasonChart />
    <section className="panel"><div className="panel-heading"><h2>Club season goals</h2></div>
      <PeriodComparisonTable
        variant="club"
        caption="Club season goals"
        rows={[...clubSeasons].reverse().map(season => ({
          label: season.label,
          href: `/club-stats/${season.slug}`,
          note: season.inProgress ? "In progress" : undefined,
          values: season.stats.goals,
        }))}
      />
    </section>
    <section className="prose panel"><h2>Same dates. Clear boundaries.</h2>
      <p>Club competitions only. National-team matches and club friendlies are excluded.</p>
      <p>From 2023/2024, Messi’s figures use the same period as Ronaldo’s club season, rather than a full MLS calendar season.</p>
      <p>The 2026/2027 season is still in progress. We review figures before publishing them.</p>
      {clubSeasons.filter(season => season.updates).map(season => <p key={season.slug}>The {season.label} totals include verified additions from the match log. <Link href="/updates">Published match updates</Link></p>)}
      <Link href="/seasons">All years &amp; seasons</Link>
    </section>
  </div>;
}
