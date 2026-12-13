import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { getPublicPages } from "../src/lib/public-pages";
import { calendarYears, snapshotDate } from "../src/lib/data";
import { proxy, config } from "../src/proxy";
import { maintenanceResponse } from "../src/lib/maintenance";

test("routing skips exempt requests while handling former language links and public maintenance mode", () => {
  for (const path of ["/admin", "/admin/blog", "/api/admin/session", "/api/admin/login", "/_vercel/insights/view", "/robots.txt", "/icon.svg", "/images/portrait.jpg", "/fonts/og/inter-latin-400.woff", "/_next/static/chunk.js", "/_next/image"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: `https://example.com${path}` }), false, path);
  }
  for (const path of ["/", "/es/goals", "/es/admin", "/administrator", "/api/administrator", "/sitemap.xml", "/llms.txt", "/opengraph-image/dark", "/api/data-version", "/api/comparison/career", "/media/blog/test.webp"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: `https://example.com${path}` }), true, path);
  }
});

test("the sitemap catalog includes public standalone routes and future published years", () => {
  const paths = getPublicPages([...calendarYears, { year: 2027 }], snapshotDate).map(page => page.path);
  assert.equal(new Set(paths).size, paths.length, "duplicate sitemap URL");
  for (const file of readdirSync("src/app", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith("page.tsx") || file.includes("[") || file.startsWith("admin/")) continue;
    const route = `/${file.replace(/^\(public\)\//, "").replace(/(^|\/)page\.tsx$/, "")}`;
    assert.ok(paths.includes(route), `${route} is missing from the public catalog`);
  }
  for (const route of ["/terms", "/privacy", "/cookies", "/disclaimer", "/accessibility", "/sitemap", "/seasons/2027", "/players/messi", "/players/ronaldo"]) assert.ok(paths.includes(route), route);
  for (const route of ["/maintenance", "/admin", "/404", "/500", "/error"]) assert.ok(!paths.includes(route), route);
});

test("maintenance is opt-in, preserves admin access, and does not deindex normal URLs", async () => {
  const original = process.env.MAINTENANCE_MODE;
  try {
    process.env.MAINTENANCE_MODE = "false";
    assert.equal(proxy(new NextRequest("https://example.com/compare")).headers.get("x-middleware-next"), "1");
    process.env.MAINTENANCE_MODE = "true";
    for (const path of ["/", "/terms", "/seasons/2026", "/sitemap.xml", "/administrator"]) {
      const response = proxy(new NextRequest(`https://example.com${path}`));
      assert.equal(response.status, 503, path);
      assert.equal(response.headers.get("Retry-After"), "300");
      assert.match(response.headers.get("Cache-Control")!, /no-store/);
      assert.equal(response.headers.get("X-Robots-Tag"), null);
      const html = await response.text();
      assert.match(html, /A short break in play/);
      assert.match(html, /barlow-condensed-800-italic\.woff/);
      assert.match(html, /exo-2-numbers\.woff2/);
      assert.match(html, /plus-jakarta-sans-latin\.woff2/);
      assert.doesNotMatch(html, /noindex/);
    }
    for (const path of ["/admin", "/api/admin/login", "/api/admin/sync", "/robots.txt", "/_next/static/test.js", "/images/portrait.jpg", "/fonts/og/barlow-condensed-800-italic.woff", "/fonts/exo-2-numbers.woff2", "/fonts/plus-jakarta-sans-latin.woff2"]) assert.equal(proxy(new NextRequest(`https://example.com${path}`)).headers.get("x-middleware-next"), "1", path);
    const api = proxy(new NextRequest("https://example.com/api/comparison/career"));
    assert.equal(api.status, 503);
    assert.match((await api.json()).error, /maintenance/);
    const dedicated = maintenanceResponse(true);
    assert.equal(dedicated.status, 503);
    assert.equal(dedicated.headers.get("X-Robots-Tag"), "noindex, follow");
  } finally {
    if (original === undefined) delete process.env.MAINTENANCE_MODE;
    else process.env.MAINTENANCE_MODE = original;
  }
});

test("legacy language URLs redirect once and English URLs ignore stored or browser preferences", () => {
  const headers = { "accept-language": "fr-FR,fr", cookie: "rivalry-locale=es" };
  for (const prefix of ["en", "es", "pt", "nl", "fr", "de", "ar", "hi", "th"]) {
    for (const path of ["/", "/goals?source=bookmark", "/seasons/2012", "/admin", "/api/ready"]) {
      const old = new NextRequest(`https://example.com/${prefix}${path === "/" ? "" : path}`, { headers });
      const response = proxy(old);
      assert.equal(response.status, 308);
      assert.equal(response.headers.get("location"), `https://example.com${path}`);
      const destination = proxy(new NextRequest(response.headers.get("location")!, { headers }));
      assert.equal(destination.headers.get("x-middleware-next"), "1");
      assert.equal(destination.headers.get("set-cookie"), null);
    }
  }
});
