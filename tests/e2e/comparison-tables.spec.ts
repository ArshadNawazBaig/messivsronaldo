import { expect, test, type Locator } from "@playwright/test";

async function expectTableToFit(table: Locator) {
  await table.evaluate(() => document.fonts.ready);
  const overflowing = await table.evaluate(el => {
    const nodes = [el.parentElement!, ...el.querySelectorAll("th, td, td > span, .metric-number")];
    return nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent);
  });
  expect(overflowing).toEqual([]);
}

test("period tables keep the lead and the year link aligned with the selected statistic", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/seasons#scope=career&metric=contributions&per90=0");
  const table = page.locator(".calendar-table");
  const row = table.locator("tbody tr").filter({ has: page.getByRole("link", { name: "2024" }) });
  await expect(row.locator("td")).toHaveText(["47", "50", "Ronaldo +3"]);
  await expect(row.getByRole("link")).toHaveAttribute("href", "/seasons/2024#scope=career&metric=contributions&per90=0");
  await expectTableToFit(table);
  await page.goto("/seasons#scope=career&metric=minutes&per90=0");
  await expect(row.locator("td")).toHaveText(["2,895", "4,441", "Ronaldo +1,546"]);
  await expectTableToFit(table);
  await page.goto("/seasons#scope=club&metric=goals&per90=0");
  await expect(table.locator("tr").filter({ hasText: "2021" }).locator("td")).toHaveText(["34", "34", "Level"]);
  await page.goto("/club-stats");
  await expectTableToFit(page.locator("[data-club-season-index]"));
});

test("comparison rows distinguish close rates, ties, missing values and lower-is-better metrics", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/head-to-head");
  const table = page.locator(".stats-table").first();
  const rate = table.locator('[data-metric="goals-per-90"]');
  await expect(rate.locator("td")).toHaveText(["0.630", "0.629"]);
  await expect(rate.getByRole("img", { name: /Messi leads/ })).toBeVisible();
  await expect(table.locator('[data-metric="appearances"]').getByRole("img", { name: /is tied/ })).toHaveCount(2);
  await expectTableToFit(table);
  await page.goto("/club-stats/2021-2022");
  const minutes = table.locator("tr").filter({ hasText: "Minutes per goal" });
  await expect(minutes.locator("td")).toHaveText(["261.0", "134.3"]);
  await expect(minutes.getByRole("img", { name: /Ronaldo leads.*lower is better/ })).toBeVisible();
  await expectTableToFit(table);
  await page.goto("/seasons/2002");
  const missing = table.locator("tr").filter({ hasText: "Goals per 90 minutes" });
  await expect(missing.locator("td").first()).toHaveText("—");
  await expect(missing.getByRole("img")).toHaveCount(0);
  await expectTableToFit(table);
});
