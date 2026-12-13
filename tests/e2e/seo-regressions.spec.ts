import { test, expect } from "@playwright/test";

test("former language bookmarks open the English page and preserve the query and fragment", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "rivalry-locale", value: "es", url: baseURL! }]);
  await page.setExtraHTTPHeaders({ "Accept-Language": "fr-FR,fr;q=0.9" });
  await page.goto("/fr/goals?source=bookmark#page-introduction");
  await expect(page).toHaveURL(/\/goals\?source=bookmark#page-introduction$/);
  expect(new URL(page.url()).pathname).toBe("/goals");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("h1")).toContainText(/goals/i);
  await expect(page.getByLabel("Choose your language")).toHaveCount(0);
  await expect(page.locator("[hreflang]")).toHaveCount(0);
});

test("article answers precede covers and image loading cannot collapse the reserved space", async ({ page }) => {
  await page.route(/\/_next\/image\?|\/images\/articles\//, route => route.abort());
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/insights/ballon-dor-2026-contenders-stats");
  const summary = page.locator('aside[aria-labelledby="article-answer"]');
  const frame = page.locator("figure > div:has(> img)").first();
  await expect(summary).toBeVisible();
  await expect(frame).toBeVisible();
  const answerBox = await summary.boundingBox();
  const coverBox = await frame.boundingBox();
  expect(answerBox!.y + answerBox!.height).toBeLessThanOrEqual(coverBox!.y);
  expect(coverBox!.height).toBeGreaterThan(150);
  const cover = frame.locator("img");
  await expect(cover).toHaveAttribute("loading", "lazy");
  await expect(cover).toHaveAttribute("data-image-fallback", "pitch");
  await expect(cover).toHaveAttribute("src", /^data:image\/svg\+xml/);
  await expect(cover).toHaveAttribute("alt", /contenders/);
  await expect(cover).not.toHaveAttribute("srcset", /.+/);
  await cover.evaluate((image: HTMLImageElement) => image.decode());
  const before = await page.locator('nav[aria-label="In this article"]').boundingBox();
  await page.unrouteAll();
  await page.reload();
  await expect(cover).toHaveAttribute("srcset", /\/_next\/image\?/);
  await cover.evaluate((image: HTMLImageElement) => image.decode());
  await expect(cover).not.toHaveAttribute("data-image-fallback", "pitch");
  const after = await page.locator('nav[aria-label="In this article"]').boundingBox();
  expect(Math.abs(before!.y - after!.y)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
});
