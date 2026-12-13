import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

test("match views have crawlable results, distinct canonicals and internal links", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const [slug, heading] of [
    ["match-history", "Match by match"], ["goals-by-opponent", "Goals by opponent"],
    ["big-games", "Finals, semi-finals &amp; knockout matches"], ["points-contribution", "Points earned from goals"],
  ]) {
    const response = await request.get("/" + slug);
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    expect(html).toContain(`<h2>${heading}</h2>`);
    expect(html).toContain("2,536");
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]+/${slug}"`));
    expect(html).toContain('href="/goals-by-opponent"');
    expect(sitemap).toContain(`/${slug}</loc>`);
  }
});

test("opponent goals, competition filters and knockout evidence survive navigation", async ({ page }) => {
  await page.goto("/match-history");
  const panel = page.getByRole("region", { name: "Match explorer" });
  const results = panel.getByRole("group", { name: "Filtered results" });
  await expect(panel).toContainText("2,536 of 2,536 appearances");
  await panel.getByRole("button", { name: "Next results" }).click();
  await expect(panel.getByRole("status")).toContainText("13–24");
  await panel.getByRole("link", { name: "Opponents", exact: true }).click();
  await expect(panel.getByRole("link", { name: "Opponents", exact: true })).toHaveAttribute("aria-current", "page");
  await panel.getByRole("searchbox", { name: "Opponent" }).fill("Real Madrid");
  await panel.getByRole("combobox", { name: "Competition" }).click();
  await page.getByRole("option", { name: "La Liga", exact: true }).click();
  await results.getByRole("link", { name: /Real Madrid.*18/ }).click();
  await expect(results.getByRole("listitem")).toHaveCount(12);
  await expect(panel).toContainText("29 of 2,536");
  await expect(page).toHaveURL(/opponent=Real\+Madrid.*competition=La\+Liga/);
  await page.reload();
  await expect(panel.getByRole("searchbox", { name: "Opponent" })).toHaveValue("Real Madrid");
  await panel.getByRole("button", { name: "Reset filters" }).click();
  await panel.getByRole("link", { name: "Big games" }).click();
  await expect(panel.getByRole("link", { name: "Big games", exact: true })).toHaveAttribute("aria-current", "page");
  await panel.getByRole("combobox", { name: "Competition" }).click();
  await page.getByRole("option", { name: "Champions League", exact: true }).click();
  await panel.getByRole("combobox", { name: "Round" }).click();
  await page.getByRole("option", { name: "Final", exact: true }).click();
  await expect(results.getByRole("listitem")).toHaveCount(9);
  await expect(results).toContainText("1–1 Atlético de Madrid");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    panel.getByRole("button", { name: "Download chart", exact: true }).click(),
  ]);
  const png = await readFile((await file.path())!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1600,1000]);
  const violations = (await new AxeBuilder({page}).include('[aria-label="Match explorer"]').analyze()).violations;
  expect(violations.filter(v => ["critical","serious"].includes(v.impact ?? "")).map(v => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("points calculations show the score without the goals, filter empty states and share", async ({ page }) => {
  await page.goto("/points-contribution#player=ronaldo&year=2026&opponent=Al+Shabab");
  const panel = page.getByRole("region", { name: "Match explorer" });
  await expect(panel.getByRole("link", { name: "Points won", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(panel.getByRole("listitem").first()).toContainText("Without goals 1–1 · +2 pts");
  await expect(panel.getByRole("listitem").getByRole("link")).toHaveCount(0);
  await expect(panel.getByRole("link", { name: "Share on Facebook" })).toHaveAttribute("href", /points-contribution.*Al%2BShabab/);
  await panel.getByRole("searchbox", { name: "Opponent" }).fill("No match available");
  await expect(panel).toContainText("No recorded matches");
  await expect(panel.getByRole("button", { name: "Download chart" })).toHaveCount(0);
});

test("the timeline shows year-specific evidence and the race links to the exact publication", async ({page}) => {
  await page.goto("/career-timeline#to=2012");
  const evidence = page.getByRole("region", { name: "Match evidence" });
  await expect(evidence).toContainText("Bayer 04 Leverkusen");
  await expect(evidence.locator("a").first()).toHaveAttribute("href","/match-history#year=2012");
  await page.getByRole("slider",{ name: "Explore a year" }).press("ArrowLeft");
  await expect(evidence).toContainText("Matches from 2011");
  await page.goto("/records");
  const progress = page.locator("#goal-progress");
  const last = progress.getByRole("listitem").first();
  await expect(last).toContainText("989 career goals");
  await expect(last.getByText("to reach 1,000", { exact: true }).locator("..")).toContainText("11");
  await expect(progress.getByRole("link", { name: "View original record" })).toHaveAttribute("href","#race-ronaldo-2026-12-12");
  await expect(progress).not.toContainText("Lower minutes per goal");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
