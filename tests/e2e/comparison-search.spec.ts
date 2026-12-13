import { discoveryUpdated } from "../../src/lib/content-discovery";
import { expect, test, type APIRequestContext } from "@playwright/test";
import type { Metric } from "../../src/lib/football";

async function publishedValues(request: APIRequestContext, id: string) {
  const response = await request.get("/api/comparison/career");
  expect(response.status()).toBe(200);
  const data = await response.json();
  const metric = data.comparison.metrics.find((item: Metric) => item.id === id);
  expect(metric).toBeDefined();
  return [String(metric.values.messi), String(metric.values.ronaldo)];
}

test("search answers and matching statistics render without JavaScript", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, locale: "en-US" });
  const page = await context.newPage();
  try {
    const values = await publishedValues(context.request, "freeKicks");
    const path = `/free-kicks`;
    const response = await page.goto(path);
    expect(response!.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("[data-focus-score]")).toHaveText(values);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", new RegExp(values.join(".*")));
    await expect(page.locator('[data-record-answers] h2')).toHaveCount(2);
    await expect(page.locator('[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(0);
    expect(await page.locator(".page-intro").innerText()).not.toMatch(/\{\d+\}/);
  } finally { await context.close(); }
});

test("focused cards retain the right metric through interactions and reloads", async ({ page, request }) => {
  const values = await publishedValues(request, "freeKicks");
  const assists = await publishedValues(request, "assists");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/free-kicks#scope=career&mode=per-90&view=scoring");
  await expect(page.locator("[data-focus-score]")).toHaveText(values);
  await expect(page.locator(".stats-table tbody tr").first()).toContainText("Direct free-kick goals");
  await page.getByRole("button", { name: "Options", exact: true }).click();
  const options = page.getByRole("dialog", { name: "Comparison options" });
  await expect(options.getByRole("radio")).toHaveCount(0);
  await expect(options.getByRole("switch")).toBeFocused();
  await options.getByRole("switch").check();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator("[data-focus-score]")).toHaveText(values);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const slug of ["assists", "penalties"] as const) {
    await page.goto(`/${slug}`);
    if (slug === "assists") await expect(page.locator("[data-focus-score]")).toHaveText(assists);
    await expect(page.locator('[data-focus-score="messi"]').locator("..")).toContainText(slug === "assists" ? "Assists" : "Penalty goals");
  }
  expect(errors).toEqual([]);
});

test("targeted pages retain canonical sitemap entries", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  const statistics = await request.get("/api/comparison/career");
  expect(statistics.status()).toBe(200);
  const { coverageEnds } = await statistics.json();
  for (const slug of ["2026", "goals", "compare", "free-kicks", "la-liga", "honours"]) {
    const path = `/${slug}`;
    const entry = xml.split("<url>").find(item => item.includes(`${path}</loc>`));
    expect(entry, path).toBeDefined();
    const editorialDate = ["goals", "compare", "la-liga"].includes(slug) ? "2026-12-13"
      : slug === "2026" ? "2026-10-26" : discoveryUpdated;
    expect(entry).toContain(`<lastmod>${[coverageEnds, editorialDate].sort().at(-1)}</lastmod>`);
  }
});
