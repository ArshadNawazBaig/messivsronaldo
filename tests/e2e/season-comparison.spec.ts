import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("visitors can select periods, compare rates and share without image downloads", async ({ page }) => {
  await page.goto("/compare-seasons");
  const tool = page.getByRole("region", { name: "Season comparison" });
  const scores = tool.locator("tbody tr").first().locator("td");
  await expect(scores).toHaveText(["73", "61"]);
  await tool.getByRole("button", { name: "Calendar years" }).click();
  await expect(scores).toHaveText(["91", "69"]);
  await tool.getByRole("combobox", { name: "Messi year" }).click();
  await page.getByRole("option", { name: "2016", exact: true }).click();
  await expect(scores).toHaveText(["59", "69"]);
  await tool.getByRole("button", { name: "Per 90" }).click();
  await expect(scores.first()).toHaveText("1.00");
  await expect(tool.locator("tbody tr").last().locator("td").first()).toHaveText("5,317");
  const share = await tool.getByRole("link", { name: "Share on Facebook" }).getAttribute("href");
  const link = new URL(share!).searchParams.get("u")!;
  expect(link).toContain("/compare-seasons#mode=year&messi=2016&ronaldo=2013&per90=1");
  await page.goto(link);
  await page.reload();
  await expect(scores.first()).toHaveText("1.00");
  await expect(tool.getByRole("button", { name: /download/i })).toHaveCount(0);
  await tool.getByRole("button", { name: "Club seasons" }).click();
  await tool.getByRole("combobox", { name: "Messi season" }).click();
  await page.getByRole("option", { name: "2002/03", exact: true }).click();
  await expect(scores.first()).toHaveText("—");
  await expect(tool).toContainText("No appearances");
  await expect(tool).not.toContainText(/NaN|Infinity/);
  await tool.getByRole("button", { name: "Totals" }).click();
  await expect(scores.first()).toHaveText("0");
  await tool.getByRole("combobox", { name: "Messi season" }).click();
  await page.getByRole("option", { name: "2026/27", exact: true }).click();
  await expect(tool).toContainText("in progress");
  await expect(tool).toContainText("MLS");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  const result = await new AxeBuilder({ page }).include('section[aria-label="Season comparison"]').analyze();
  expect(result.violations.map(v => [v.id, v.nodes[0].failureSummary])).toEqual([]);
});

test("visitors can explore charts without image download controls", async ({ page }) => {
  await page.goto("/seasons/2016#scope=club&metric=assists&per90=1");
  const chart = page.locator("[data-interactive-chart]");
  await expect(chart.locator("[data-heading]")).toContainText("Assists");
  await expect(chart.getByRole("button", { name: /download/i })).toHaveCount(0);
  await chart.getByRole("button", { name: "Bars" }).click();
  await chart.getByRole("img").press("ArrowRight");
  await expect(chart.locator('[aria-live="polite"]')).toContainText("2017");
  await expect(chart.getByRole("button", { name: /download/i })).toHaveCount(0);
});

test("season discovery and competition-specific titles work without scripts", async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const classic = page.getByRole("region", { name: "Classic comparisons" });
    for (const path of ["/seasons/2016", "/seasons/2018", "/seasons/2020", "/club-stats/2010-2011", "/club-stats/2017-2018", "/compare-seasons"]) {
      await expect(classic.locator(`a[href="${path}"]`)).toBeVisible();
    }
    await page.goto("/seasons/2016");
    for (const slug of ["2015-2016", "2016-2017"]) {
      await expect(page.locator(`main a[href="/club-stats/${slug}"]`).first()).toBeVisible();
    }
    await page.goto("/seasons/2017-18");
    await expect(page).toHaveTitle(/2017\/18.*La Liga & Champions League/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /34 La Liga goals.*26.*Champions League.*6 and 15/);
    await page.goto("/club-stats/2010-2011");
    await expect(page).toHaveTitle(/53 Club Goals Each/);
    await page.goto("/compare-seasons");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/compare-seasons$/);
    await expect(page.getByRole("table").locator("tbody tr").first()).toContainText("73");
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/compare-seasons</loc>");
  } finally {
    await context.close();
  }
});
