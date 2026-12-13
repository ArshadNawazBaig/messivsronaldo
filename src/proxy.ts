import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin } from "@/lib/hosting";
import { maintenanceExempt, maintenanceHeaders, maintenanceResponse } from "@/lib/maintenance";
import { canonicalPath } from "@/lib/public-navigation";

// These file requests would otherwise hit the single-segment [slug] page,
// rendering a full comparison layout and its statistics for each missing file.
const unsupportedRootFile = /^\/(?:\.[^/]+|[^/]+\.(?:php|sql|sqlite|zip|gz|env|bak|ya?ml|log|json|js|config))$/i;

function publicRedirectUrl(request: NextRequest, pathname: string) {
  const url = new URL(requestOrigin(request) ?? request.nextUrl.origin);
  url.pathname = pathname;
  url.search = request.nextUrl.search;
  return url;
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const bare = canonicalPath(path);
  if (process.env.MAINTENANCE_MODE === "true" && !maintenanceExempt(bare)) {
    if (bare.startsWith("/api/")) return NextResponse.json({ error: "Temporarily unavailable for maintenance. Please try again shortly." }, { status: 503, headers: maintenanceHeaders });
    return maintenanceResponse();
  }
  if (path !== bare) return NextResponse.redirect(publicRedirectUrl(request, bare), 308);
  if ((request.method === "GET" || request.method === "HEAD") && unsupportedRootFile.test(path)
    && request.headers.get("sec-fetch-dest") !== "document") {
    return new NextResponse(null, { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|_vercel(?:/|$)|admin(?:/|$)|api/admin(?:/|$)|images/|fonts/|icon\\.svg$|favicon\\.ico$|robots\\.txt$).*)"] };
