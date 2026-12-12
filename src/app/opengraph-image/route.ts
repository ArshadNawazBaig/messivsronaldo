// Older share links used a query parameter for the color scheme.
export function GET() {
  return new Response(null, { status: 307, headers: {
    Location: "/opengraph-image/dark",
    "Cache-Control": "public, max-age=86400, s-maxage=86400",
  } });
}
