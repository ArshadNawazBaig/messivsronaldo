import { expect, test } from "@playwright/test";
import { scopeIds } from "../../src/lib/data";

const privateSources = /messivsronaldo\.app|rsssf\.org|espn\.com|transfermarkt\.|api-football\.com|whoscored\.com|tff\.org/i;

test("statistics and articles keep verification links out of public HTML and metadata", async ({ request }) => {
  test.setTimeout(120_000);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).pathname);
  expect(paths).toEqual(expect.arrayContaining(["/match-history", "/methodology", "/updates", "/answers"]));

  // Check the server response, including article pages that are rendered on demand.
  const allowed = new Set(["www.facebook.com", "www.instagram.com", "x.com", "wa.me", "www.pinterest.com",
    "messivsronaldo17.com", "www.messivsronaldo17.com"]);
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    await response.dispose();
    expect(privateSources.exec(html)?.[0], path).toBeUndefined();
    if (["/credits", "/privacy", "/cookies", "/terms"].includes(path)) continue;
    for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="(https?:\/\/[^"]+)"/gi)) {
      const target = new URL(href);
      expect(allowed.has(target.hostname) || target.origin === new URL(response.url()).origin, path + " → " + href).toBe(true);
    }
  }
});

test("comparison API links point readers to our records and counting rules", async ({ request }) => {
  for (const scope of scopeIds) {
    const response = await request.get("/api/comparison/" + scope);
    expect(response.ok()).toBe(true);
    const payload = await response.json();
    expect(JSON.stringify(payload)).not.toMatch(privateSources);
    expect(payload.sources.map(({ url }: { url: string }) => url)).toEqual(["/match-history", "/methodology"]);
  }
});
