import { getPublishedData } from "@/lib/server-data";
import { isScope, scopeIds } from "@/lib/data";
export const revalidate = 86400;
export function generateStaticParams() { return scopeIds.map(scope => ({ scope })); }
export async function GET(_request: Request, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return Response.json({ error: "Unknown comparison scope" }, { status: 404 });
  const { scopes, snapshotDate, reviewedDate, datasetVersion, coverageNote } = await getPublishedData();
  return Response.json({ version: datasetVersion, coverageEnds: snapshotDate, sourcesReviewed: reviewedDate, live: false, coverageNote, comparison: scopes[scope], sources: [
    { name: "Match history", title: "Senior appearances and goals", url: "/match-history", note: "Filter by player, competition, opponent or year." },
    { name: "Methodology", title: "Counting rules", url: "/methodology", note: "Definitions, calculations and coverage." },
  ] }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=86400, must-revalidate", "X-Robots-Tag": "noindex" } });
}
