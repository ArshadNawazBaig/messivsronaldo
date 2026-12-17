import { expect, test, type Locator, type Page } from "@playwright/test";

async function expectHonoursScores(page: Page, messi: string, ronaldo: string) {
  const messiScore = page.locator('[data-focus-score="messi"]');
  await expect(messiScore).toHaveText(messi);
  await expect(page.locator('[data-focus-score="ronaldo"]')).toHaveText(ronaldo);
  await page.evaluate(() => document.fonts.ready);
  const { initial, empty, filled } = await messiScore.locator("../..").evaluate(grid => {
    function position(player: string) {
      const box = grid.getBoundingClientRect();
      const score = grid.querySelector(`[data-focus-score="${player}"]`)!;
      const rect = score.getBoundingClientRect();
      return { center: (rect.x + rect.width / 2 - box.x) / box.width, top: rect.y - box.y };
    }
    const layout = () => ({
      height: grid.getBoundingClientRect().height,
      messi: position("messi"),
      ronaldo: position("ronaldo"),
    });
    // Auto ads can insert an empty placement before the first score, then fill it.
    const initial = layout();
    const slot = document.createElement("div");
    slot.className = "google-auto-placed";
    grid.prepend(slot);
    const empty = layout();
    slot.style.height = "90px";
    const filled = layout();
    slot.remove();
    return { initial, empty, filled };
  });
  expect(initial.messi.center).toBeCloseTo(0.25);
  expect(initial.ronaldo.center).toBeCloseTo(0.75);
  expect(initial.messi.top).toBe(initial.ronaldo.top);
  expect(empty).toEqual(initial);
  expect(filled).toEqual({ ...initial, height: initial.height + 90 });
}

async function expectHonoursTableToFit(table: Locator) {
  await table.evaluate(() => document.fonts.ready);
  const overflow = await table.evaluate(el => {
    const cells = [el.parentElement!, ...el.querySelectorAll("th, td, .metric-number")];
    return cells.filter(cell => cell.scrollWidth > cell.clientWidth + 1).map(cell => cell.textContent);
  });
  expect(overflow).toEqual([]);
}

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

test("the trophy cabinet keeps both scores visible and lets readers reveal counting notes", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/honours");
  await expectHonoursScores(page, "49", "37");
  const table = page.locator(".trophy-table");
  const toggle = page.getByRole("switch", { name: "Show notes" });
  const note = table.getByText(/Ronaldo's 2016 title is included/);
  await expect(toggle).not.toBeChecked();
  await expect(note).toBeHidden();
  await expect(table.locator("tbody th")).toHaveCount(15);
  await expect(table.locator("tbody tr").first().locator("td")).toHaveText(["4", "5"]);
  await expect(table.getByRole("img", { name: /is tied for uefa super cup/ })).toHaveCount(2);
  await expect(table.locator("tfoot td")).toHaveText(["49", "37"]);
  await expectHonoursTableToFit(table);
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toBeChecked();
  await expect(note).toBeVisible();
  await expectHonoursTableToFit(table);
  await toggle.click();
  await expect(note).toBeHidden();
});

test("award pages show scoped records, paired portraits and search metadata", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [slug, messi, ronaldo] of [["ballon-dor", "8", "5"], ["golden-boots", "6", "4"], ["man-of-the-match", "333", "168"], ["fifa-awards", "3", "2"], ["uefa-awards", "2", "3"]]) {
    const response = await page.goto(`/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).not.toBeEmpty();
    await expect(page.locator("#page-introduction img")).toHaveCount(2);
    await expectHonoursScores(page, messi, ronaldo);
    const table = page.locator(".year-table");
    await expect(table.locator("thead th")).toHaveCount(3);
    await expectHonoursTableToFit(table);
    if (slug === "man-of-the-match") {
      await expect(table.locator("tbody td")).toHaveText([messi, ronaldo, "51%", "30%"]);
      await expect(table.locator("tfoot")).toHaveCount(0);
    } else {
      await expect(table.locator("tfoot td")).toHaveText([messi, ronaldo]);
      await expect(table.locator('tbody td[data-player="messi"]').getByText("Winner")).toHaveCount(Number(messi));
      await expect(table.locator('tbody td[data-player="ronaldo"]').getByText("Winner")).toHaveCount(Number(ronaldo));
    }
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
