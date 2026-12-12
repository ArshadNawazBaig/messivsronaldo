import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin } from "@/lib/hosting";
import { maintenanceExempt, maintenanceHeaders, maintenanceResponse } from "@/lib/maintenance";
import { canonicalPath } from "@/lib/public-navigation";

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
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|_vercel(?:/|$)|admin(?:/|$)|api/admin(?:/|$)|images/|fonts/|icon\\.svg$|favicon\\.ico$|robots\\.txt$).*)"] };
