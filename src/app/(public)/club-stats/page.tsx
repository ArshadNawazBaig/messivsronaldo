import { PageIntro } from "@/components/rivalry-hero";
import { ClubSeasonNavigation } from "@/components/club-season-navigation";
import { ClubSeasonChart } from "@/components/record-charts";
import Link from "@/components/public-link";
import { PageContext } from "@/components/page-context";
import { clubSeasons } from "@/lib/club-seasons";
import { pageMetadata } from "@/lib/site";

const title = "Messi vs Ronaldo by Club Season – Goals, Assists & Stats";
const description = "Compare Messi and Ronaldo across all club competitions from 2002/03 to 2026/27. Explore goals, assists and goals per 90 or download a chart.";
export async function generateMetadata() { return pageMetadata(title, description, "/club-stats"); }

export default function ClubSeasonsPage() {
  return <div className="page-container inner-page">
    <PageContext path="/club-stats" title={title} description={description} kind="CollectionPage" players={["messi", "ronaldo"]} breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/club-stats", name: "Club seasons" }]} />
    <PageIntro heading={title}><p>{description}</p></PageIntro>
    <div className="archive-link"><Link href="/compare-seasons">Compare two different club seasons</Link></div>
    <ClubSeasonNavigation />
    <ClubSeasonChart />
    <section className="panel"><div className="panel-heading"><h2>Club season goals</h2></div>
      <div className="year-table-wrap"><table className="year-table calendar-table" data-club-season-index>
        <caption className="sr-only">Club season goals</caption>
        <thead><tr><th scope="col">Season</th><th scope="col">Messi</th><th scope="col">Ronaldo</th></tr></thead>
        <tbody>{[...clubSeasons].reverse().map(season => <tr key={season.slug}>
          <th scope="row"><Link href={`/club-stats/${season.slug}`} prefetch={false}>{season.label}</Link>{season.inProgress && <small>In progress</small>}</th>
          <td className="messi-text">{season.stats.goals.messi}</td><td className="ronaldo-text">{season.stats.goals.ronaldo}</td>
        </tr>)}</tbody>
      </table></div>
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
