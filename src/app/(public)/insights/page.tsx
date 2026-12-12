import { PageIntro } from "@/components/rivalry-hero";
import { PageContext } from "@/components/page-context";
import { EditorialCards } from "@/components/editorial";
import { pageMetadata } from "@/lib/site";
export async function generateMetadata() { return pageMetadata("Football analysis: Ballon d’Or, records & stats", "Explore Ballon d’Or 2026 contenders, verified season stats and Messi–Ronaldo records with sourced analysis and interactive comparisons.", "/insights"); }
export default function InsightsPage() { return <div className="page-container inner-page"><PageContext path="/insights" title="Football analysis: Ballon d’Or, records &amp; stats" kind="CollectionPage" breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/insights", name: "The reading room" }]} /><PageIntro heading="Football analysis: Ballon d’Or, records &amp; stats"><p>The award debates, the standout seasons and the numbers behind them.</p></PageIntro><EditorialCards /></div>; }
