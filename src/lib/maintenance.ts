import { statusStyles } from "./status-styles";

export const maintenanceHeaders = { "Cache-Control": "no-store, max-age=0", "Retry-After": "300" };

export function maintenanceExempt(path: string) {
  return ["/admin", "/api/admin", "/_next", "/images"].some(prefix => path === prefix || path.startsWith(`${prefix}/`))
    || ["/api/ready", "/robots.txt", "/icon.svg", "/favicon.ico", "/fonts/og/barlow-condensed-800-italic.woff", "/fonts/exo-2-numbers.woff2", "/fonts/plus-jakarta-sans-latin.woff2", "/maintenance"].includes(path);
}

export function maintenanceResponse(dedicatedPage = false) {
  // Static HTML works during a database outage. Do not put noindex on normal
  // URLs during temporary maintenance; HTTP 503 communicates the outage.
  // No React or image service is required for the outage page.
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Maintenance</title>${dedicatedPage ? '<meta name="robots" content="noindex, follow">' : ""}<style>${statusStyles}
@font-face{font-family:"Plus Jakarta Sans";src:url("/fonts/plus-jakarta-sans-latin.woff2") format("woff2");font-weight:200 800;font-display:swap}
.rivalry-status-standalone{--font-body:"Plus Jakarta Sans"}
.rivalry-status-pitch{grid-template-columns:1fr auto 1fr}
.rivalry-status-pitch:before,.rivalry-status-pitch:after{content:'10';font:italic 800 24cqw/1 "Exo 2",sans-serif;color:transparent;-webkit-text-stroke:1px #15e0dc88}
.rivalry-status-pitch:after{content:'7';-webkit-text-stroke-color:#ff4b8988}</style></head>
<body class="rivalry-status-standalone"><header class="rivalry-status-header"><a href="/" aria-label="The Rivalry home"><svg aria-hidden="true" width="38" height="38" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#131416"/><path fill="#d1fe17" transform="translate(32.64 32) scale(1.4) skewX(-17)" d="M-10.5-12.5h5v25h-5zM-2.5-17.5h5v35h-5zM5.5-9.5h5v19h-5z"/></svg>THE RIVALRY</a></header>
<main class="rivalry-status"><div class="rivalry-status-layout"><div><span class="rivalry-status-kicker">503 / TEMPORARILY UNAVAILABLE</span><h1>A short break in play.</h1><p>This page is temporarily unavailable for maintenance. Please try again in a few minutes. Thank you for your patience.</p><div class="rivalry-status-actions"><a href="${dedicatedPage ? "/" : ""}">Try again</a></div></div><div class="rivalry-status-pitch" aria-hidden="true"><span>503</span></div></div><div class="rivalry-status-links"><span>The Rivalry · Two careers. Every chapter.</span><a href="/admin">Admin sign-in</a></div></main></body></html>`;
  return new Response(html, { status: 503, headers: { ...maintenanceHeaders, "Content-Type": "text/html; charset=utf-8", ...(dedicatedPage ? { "X-Robots-Tag": "noindex, follow" } : {}) } });
}
