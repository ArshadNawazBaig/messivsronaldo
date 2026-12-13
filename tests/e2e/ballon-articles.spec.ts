import { test, expect } from "@playwright/test";
import { ballonArticles as awardSeeds } from "../../src/lib/ballon-articles";
import { getArticle } from "../../src/lib/articles";
import { calendarYears, snapshotDate } from "../../src/lib/data";
import { getPublicPages } from "../../src/lib/public-pages";

const ballonArticles = awardSeeds.map(seed => getArticle(seed.slug)!);
const canonicalOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://messivsronaldo17.com";

test.describe("crawlable award articles", () => {
  test.use({ javaScriptEnabled: false });
  test("pages deliver complete article text, tables and search metadata without JavaScript", async ({ page }) => {
    test.setTimeout(120_000);
    for (const article of ballonArticles) {
        const path = `/insights/${article.slug}`;
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
        await expect(page.locator("h1")).toHaveText(article.title);
        await expect(page.locator("aside p")).toHaveText(article.summary!);
        await expect(page.locator("table tbody tr")).toHaveCount(article.tables![0].rows.length);
        for (const [index, section] of article.sections.entries()) await expect(page.locator(`section:has(> #section-${index}) > p`)).toHaveText(section.text.split(/\n\s*\n/));
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${canonicalOrigin}${path}`);
        await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${canonicalOrigin}${article.image!.path}`);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", article.description);
        const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
        const schema = schemas.map(s => JSON.parse(s)).find(s => s["@type"] === "Article");
        expect(schema.headline).toBe(article.title);
        expect(schema.dateModified).toBe(article.updated);
        expect(schema.inLanguage).toBe("en");
        expect(schema.citation).toBeUndefined();
        await expect(page.locator('article a[href^="http"]')).toHaveCount(0);
        expect(schemas.map(s=>JSON.parse(s)).some(s=>s["@type"] === "BreadcrumbList")).toBe(true);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow, `en ${article.slug}`).toBe(false);
      }
  });
});

test("the summary, cover and article align with contents on the right or above the text on phones", async ({ page, isMobile }) => {
  await page.goto("/insights/ballon-dor-2026-date-voting-rules");
  await page.evaluate(() => document.fonts.ready);
  const contents = page.getByRole("navigation", { name: "In this article" });
  const nav = await contents.boundingBox();
  const summary = await page.locator("#article-summary").boundingBox();
  const cover = await page.locator(".article-page figure").first().boundingBox();
  const text = await page.locator(".article-page .prose").boundingBox();
  for (const box of [summary, cover]) {
    expect(Math.abs(box!.x - text!.x)).toBeLessThan(1);
    expect(Math.abs(box!.width - text!.width)).toBeLessThan(1);
  }
  if (isMobile) {
    expect(cover!.y + cover!.height).toBeLessThan(nav!.y);
    expect(nav!.y + nav!.height).toBeLessThan(text!.y);
  } else {
    expect(text!.x + text!.width).toBeLessThan(nav!.x);
    expect(Math.abs(summary!.y - nav!.y)).toBeLessThan(1);
    const summaryHeading = await page.locator("#article-answer").boundingBox();
    const contentsHeading = await contents.getByRole("heading").boundingBox();
    expect(Math.abs(summaryHeading!.y - contentsHeading!.y)).toBeLessThan(1);
  }

  await contents.locator('a[href="#section-2"]').click();
  const heading = page.locator("#section-2");
  await expect(heading).toBeInViewport({ ratio: 1 });
  if (!isMobile) {
    await expect(contents).toBeInViewport({ ratio: 1 });
    const header = await page.locator(".rivalry-header").boundingBox();
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  }
});

test("article navigation hydrates, table links work and pages fit under both system color schemes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if(message.type() === "error") errors.push(message.text()); });
  await page.goto(`/insights/${ballonArticles[1].slug}`);
  await page.getByRole("navigation", { name: "In this article" }).locator('a[href="#table-0"]').click();
  await expect(page).toHaveURL(/#table-0$/);
  await expect(page.locator("table tbody tr").first().locator("td")).toHaveText(["61", "42"]);
  await expect(page.locator("table tbody tr").nth(3).locator("td")).toHaveText(["14", "15"]);
  const relatedArticle = page.locator(`[data-related-reading] a[href="/insights/${ballonArticles[0].slug}"]`);
  await expect(relatedArticle).toContainText(ballonArticles[0].title);
  await relatedArticle.click();
  await expect(page.locator("h1")).toHaveText(ballonArticles[0].title);
  await page.goto(`/insights/${ballonArticles[2].slug}`);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("new articles appear in the sitemap and directory without replacing calculator guides", async ({ page, request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for(const article of ballonArticles) expect(xml).toContain(`<loc>${canonicalOrigin}${`/insights/${article.slug}`}</loc>`);
  // Local CMS publications can add URLs beyond the built-in catalog.
  expect(xml.match(/<url>/g)!.length).toBeGreaterThanOrEqual(getPublicPages(calendarYears, snapshotDate).length);
  await page.goto("/insights");
  for(const article of ballonArticles) await expect(page.getByRole("link", { name: new RegExp(article.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })).toBeVisible();
  await page.goto("/scoring-calculator");
  await expect(page.locator('.editorial-card[href*="ballon-dor"]')).toHaveCount(0);
  await expect(page.locator(".editorial-card")).toHaveCount(3);
});
