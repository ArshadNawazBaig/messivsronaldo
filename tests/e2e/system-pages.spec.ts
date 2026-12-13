import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("every sitemap URL has a unique canonical and uses the illustrated site layout", async ({ request }) => {
  test.setTimeout(120_000);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(urls.length).toBeGreaterThan(65);
  expect(new Set(urls).size).toBe(urls.length);
  const paths = urls.map(url => new URL(url).pathname);
  for (const path of ["/terms", "/privacy", "/cookies", "/disclaimer", "/accessibility", "/sitemap", "/seasons/2002", "/seasons/2026"]) expect(paths).toContain(path);
  for (const path of ["/admin", "/maintenance", "/error", "/404", "/500"]) expect(paths).not.toContain(path);
  for (const [index, path] of paths.entries()) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).toContain('class="rivalry-header"');
    expect(html, path).toContain('id="page-introduction"');
    expect(html.match(/<h1\b/g), path).toHaveLength(1);
    const artwork = path.startsWith("/players/")
      ? `/images/illustrations/${path.split("/").at(-1)}.png`
      : "/images/brand/rivalry-duo.png";
    expect(html.replaceAll(/%2F/gi, "/"), path).toContain(artwork);
    expect(html, path).not.toMatch(/world-cup-2026(?:-cutout)?\.(?:jpg|webp)/);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical, path).toBe(urls[index]);
  }
});

test("policy pages, directory and footer work under both system color schemes and fit the viewport", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/terms", "/privacy", "/cookies", "/disclaimer", "/accessibility", "/sitemap"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    const footer = page.getByRole("navigation", { name: "Footer navigation" });
    await expect(footer.getByRole("link", { name: "Terms of use" })).toHaveAttribute("href", "/terms");
    await expect(footer.getByRole("link", { name: "Site map" })).toHaveAttribute("href", "/sitemap");
    await expect(footer.locator('a[href^="/admin"]')).toHaveCount(0);
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(results.violations, `${path}, ${colorScheme}`).toEqual([]);
    }
  }
  await page.goto("/terms");
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Use the website responsibly" }).click();
  await expect(page).toHaveURL(/#fair-use-of-the-site$/);
  await expect(page.locator("#fair-use-of-the-site")).toBeInViewport();
});

test("the 404 overview link uses the rounded action style and respects motion preferences", async ({ page, isMobile }) => {
  for (const path of ["/404", "/seasons/no-such-year"]) {
    await page.goto(path);
    const back = page.getByRole("link", { name: "Back to the overview" });
    await expect(back).toHaveAttribute("href", "/");
    await expect(back).toHaveCSS("border-radius", "100px");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await back.hover();
    const animation = () => back.evaluate(el => getComputedStyle(el, "::after").animationName);
    expect(await animation()).toBe(isMobile ? "none" : "football-roll");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await animation()).toBe("none");
  }
});

test("unknown routes return a branded 404 and let visitors recover", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const path of ["/404", "/this-page-does-not-exist", "/players/not-a-player", "/seasons/no-such-year", "/club-stats/unknown", "/insights/no-such-article", "/unknown/nested/page"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "A little wide of the mark." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.waitForLoadState("networkidle");
    const directives = await page.locator('meta[name="robots"]').evaluateAll(tags => tags.map(tag => tag.getAttribute("content")));
    expect(directives.length, path).toBeGreaterThan(0);
    for (const directive of directives) expect(directive, path).toContain("noindex");
    expect(errors, path).toEqual([]);
  }
  expect((await page.reload())?.status()).toBe(404);
  await page.waitForLoadState("networkidle");
  expect(errors, "reloading a missing page").toEqual([]);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  }
  await page.getByRole("link", { name: "Back to the overview" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator('[data-comparison-card="career"]')).toBeVisible();
  expect(errors, "recovering from a missing page").toEqual([]);
});

test("the maintenance screen uses 503 without taking the public website offline", async ({ page, request }) => {
  const response = await page.goto("/maintenance");
  expect(response?.status()).toBe(503);
  expect(response?.headers()["retry-after"]).toBe("300");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByRole("heading", { name: "A short break in play." })).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page).toHaveURL("/");
  expect((await request.get("/admin")).status()).toBe(200);
  expect((await request.get("/robots.txt")).status()).toBe(200);
});
