import { expect, test, type Page } from "@playwright/test";

async function openHonours(page: Page) {
  if (!await page.locator("#nav-trigger-honours").isVisible()) await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator("#nav-trigger-honours").click();
  await expect(page.locator("#nav-panel-honours")).toBeVisible();
  // A touch click in WebKit does not focus buttons for keyboard events.
  await page.locator("#nav-trigger-honours").focus();
}

test("honours uses the same accessible dropdown behavior as scoring records", async ({ page }) => {
  await page.goto("/honours");
  await openHonours(page);
  const trigger = page.locator("#nav-trigger-honours");
  const panel = page.locator("#nav-panel-honours");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(panel.locator("a")).toHaveCount(6);
  await expect(panel.locator('a[href="/honours"]')).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(panel.locator("a").first()).toBeFocused();
  await panel.getByRole("link", { name: "Golden Boots" }).click();
  await expect(page).toHaveURL(/\/golden-boots$/);
  await expect(panel).toBeHidden();
  await expect(trigger.locator("..")).toHaveClass(/is-current/);
  await openHonours(page);
  await expect(panel.locator('a[href="/golden-boots"]')).toHaveAttribute("aria-current", "page");
  await page.locator("#nav-trigger-scoring").click();
  await expect(panel).toBeHidden();
  await expect(page.locator("#nav-panel-scoring")).toBeVisible();
  const bounds = await page.locator("#nav-panel-scoring").boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
});

test("award pages show scoped records, paired portraits and search metadata", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [slug, messi, ronaldo] of [["ballon-dor", "8", "5"], ["golden-boots", "6", "4"], ["man-of-the-match", "333", "168"], ["fifa-awards", "3", "2"], ["uefa-awards", "2", "3"]]) {
    const response = await page.goto(`/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).not.toBeEmpty();
    await expect(page.locator("#page-introduction img")).toHaveCount(2);
    await expect(page.locator('[data-focus-score="messi"]')).toHaveText(messi);
    await expect(page.locator('[data-focus-score="ronaldo"]')).toHaveText(ronaldo);
    await expect(page.locator(".year-table thead th")).toHaveCount(3);
    await expect(page.getByRole("columnheader", { name: "Evidence", exact: true })).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${slug}$`));
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    if (slug === "man-of-the-match") await expect(page.getByText(/This is partial career coverage/)).toBeVisible();
    if (slug === "golden-boots") await expect(page.getByText(/exclude individual league and international tournament Golden Boots/)).toBeVisible();
  }
  expect(errors).toEqual([]);
});


test("new award pages are searchable and included in the sitemap", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search the site" }).click();
  await page.getByRole("textbox", { name: "Search pages" }).fill("Golden");
  await page.locator('.search-results a[href="/golden-boots"]').click();
  await expect(page).toHaveURL(/\/golden-boots$/);
  const sitemap = await request.get("/sitemap.xml");
  const xml = await sitemap.text();
  for (const slug of ["ballon-dor", "golden-boots", "man-of-the-match", "fifa-awards", "uefa-awards"]) expect(xml).toContain(`${`/${slug}`}</loc>`);
  // Published articles can extend the sitemap independently of these award pages.
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(new Set(urls).size).toBe(urls.length);
});
