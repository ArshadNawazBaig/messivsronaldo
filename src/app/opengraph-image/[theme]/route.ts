import { getPublishedData } from "@/lib/server-data";
import { renderSocialImage } from "@/lib/social-image-renderer";

export const runtime = "nodejs";
export const revalidate = 86400;
// Render the first share preview at build time. The statistics tag still
// expires it when an editor or the daily sync publishes new results.
export function generateStaticParams() { return [{ theme: "dark" }]; }

export async function GET(_request: Request, { params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  if (theme === "light") return new Response(null, { status: 307, headers: { Location: "/opengraph-image/dark" } });
  if (theme !== "dark") return new Response(null, { status: 404 });
  const { scopes, snapshotDate } = await getPublishedData();
  // Await rendering before returning so transient failures cannot become an ISR
  // response. The statistics tag invalidates the image after publication.
  const image = await renderSocialImage({ goals: scopes.career.goals, asOf: snapshotDate });
  return new Response(await image.arrayBuffer(), { headers: {
    "Content-Type": "image/png", "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=0, s-maxage=86400, must-revalidate",
  } });
}
