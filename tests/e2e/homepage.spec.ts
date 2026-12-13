import { expect, test } from "@playwright/test";
import { primaryCard, showStats } from "./comparison-helpers";

test("the first card follows the selected competition and preserves appearances in rate mode", async ({ page, request }) => {
  const { comparison } = await (await request.get("/api/comparison/champions-league")).json();
  await page.goto("/");
  const card = primaryCard(page);
  await showStats(page);
  await page.getByRole("button", { name: "Champions League", exact: true }).click();
  await expect(card).toHaveAttribute("data-comparison-card", "champions-league");
  const stat = (player: string, metric: string) => card.locator(`[data-stat="${metric}"][data-player="${player}"] b`);
  for (const player of ["messi", "ronaldo"] as const) {
    for (const id of ["goals", "assists", "appearances"]) {
      const metric = comparison.metrics.find((item: { id: string }) => item.id === id);
      await expect(stat(player, id)).toHaveText(metric.values[player].toLocaleString("en-US"));
    }
  }

  await page.getByRole("button", { name: "Options", exact: true }).click();
  await page.getByRole("radio", { name: "Goals per appearance", exact: true }).check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  for (const player of ["messi", "ronaldo"] as const) {
    await expect(stat(player, "goals")).toHaveText((comparison.goals[player] / comparison.appearances[player]).toFixed(2));
    await expect(stat(player, "appearances")).toHaveText(comparison.appearances[player].toLocaleString("en-US"));
  }
  await expect(page.getByRole("button", { name: "Options", exact: true })).toBeVisible();
});

test("the stacked comparisons have independent units and expandable tables", async ({ page, request }) => {
  const { comparison } = await (await request.get("/api/comparison/club")).json();
  await page.goto("/");
  const career = primaryCard(page);
  const club = page.getByRole("region", { name: "Club career", exact: true });
  await expect(page.locator("[data-comparison-card]")).toHaveCount(8);
  await club.getByRole("button", { name: "Per 90" }).click();
  await expect(club.locator('[data-stat="goals"] b')).toHaveText(
    ["messi", "ronaldo"].map(id => (90 * comparison.goals[id] / comparison.minutes[id]).toFixed(2))
  );
  await expect(career.getByRole("button", { name: "Totals" })).toHaveAttribute("aria-pressed", "true");
  await expect(club.getByRole("table")).toBeHidden();
  await club.locator("summary").press("Enter");
  await expect(club.getByRole("columnheader", { name: "Per 90" })).toBeVisible();
  await expect(career.getByRole("table")).toBeHidden();
  await club.getByRole("button", { name: "Totals" }).click();
  await expect(club.locator('[data-stat="goals"] b')).toHaveText([String(comparison.goals.messi), String(comparison.goals.ronaldo)]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the 1,000 goal tracker uses career totals and rounds match estimates up", async ({ page, request }) => {
  const { comparison } = await (await request.get("/api/comparison/career")).json();
  await page.goto("/");
  const race = page.getByRole("button", { name: /Race to 1,000/ });
  await race.click();
  const dialog = page.getByRole("dialog", { name: "Race to 1,000 goals" });
  const pace = dialog.getByLabel("Goals per appearance");
  await pace.fill("0");
  await expect(dialog).toContainText("Enter a rate");
  await pace.fill("0.7");
  for (const player of ["messi", "ronaldo"]) {
    const left = 1000 - comparison.goals[player];
    await expect(race).toContainText(left > 0 ? `${left} to go` : "Reached");
    await expect(dialog).toContainText(left > 0 ? `${Math.ceil(left * 10 / 7)} more match` : "Target reached");
  }
  await expect(dialog.getByRole("link", { name: /separate rates/ })).toHaveAttribute("href", "/milestone-planner");
  await expect(dialog.getByRole("link", { name: /match-by-match/ })).toHaveAttribute("href", "/records#goal-progress");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the Ballon d’Or totals stay clear of the summary on phones and tablets", async ({ page }) => {
  await page.goto("/");
  const awards = page.locator("#home-awards");
  await awards.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 390, 430, 700, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await awards.evaluate(section => {
      const bounds = (selector: string) => section.querySelector(selector)!.getBoundingClientRect();
      const heading = bounds(".legacy-card h2");
      const totals = bounds(".legacy-counts");
      const text = bounds(".legacy-card p");
      const link = bounds(".legacy-card a");
      return {
        fits: section.scrollWidth <= section.clientWidth,
        textInOrder: heading.bottom <= text.top && text.bottom <= link.top,
        totalsClear: heading.right <= totals.left && (totals.bottom <= text.top || text.right <= totals.left),
      };
    });
    expect(layout, `Awards layout at ${width}px`).toEqual({ fits: true, textInOrder: true, totalsClear: true });
  }
});

test("the Club shortcut shows whole careers and the current-club link opens the narrower record", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Comparisons", exact: true });
  await nav.getByRole("link", { name: "Club", exact: true }).click();
  await expect(page).toHaveURL(/\/clubs$/);
  await expect(page.locator('[data-comparison-card="club"]')).toBeVisible();
  await expect(nav.getByRole("link", { name: "Club", exact: true })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "All time" }).click();
  await page.getByRole("link", { name: /Current club goals/ }).click();
  await expect(page.locator('[data-comparison-card="current-clubs"]')).toBeVisible();
});

test("homepage timeline and contextual answers can be explored with the keyboard", async ({ page }) => {
  await page.goto("/");
  const timeline = page.locator(".comparison-timeline");
  await expect(timeline.locator("[data-interactive-chart]")).toBeHidden();

  await timeline.locator("summary").focus();
  await page.keyboard.press("Enter");
  const chart = timeline.locator("[data-interactive-chart]");
  await expect(chart).toBeVisible();
  const plot = chart.getByRole("img");
  await plot.focus();
  await plot.press("Home");
  await expect(chart.locator('[aria-live="polite"]')).toContainText("2002");
  await plot.press("End");
  await expect(chart.locator('[aria-live="polite"]')).toContainText("2026");

  const answer = page.locator(".comparison-guide details").filter({ hasText: "How do their assists compare?" });
  await expect(answer.getByRole("link")).toBeHidden();
  await answer.locator("summary").focus();
  await page.keyboard.press("Space");
  await expect(answer.getByRole("link", { name: "See assists, goal contributions and counting rules" })).toBeVisible();
});

test("scores, secondary totals, details and inline digits share the numeric font", async ({ page }) => {
  await page.goto("/");
  const card = primaryCard(page);
  await showStats(page);
  const score = card.locator('[data-stat="goals"] b').first();
  const scoreFamily = await score.evaluate(el => getComputedStyle(el).fontFamily);
  expect(scoreFamily).toMatch(/^["']?Exo 2["']?,/);
  await expect(card.locator("strong").first()).toHaveCSS("font-family", scoreFamily);
  await expect(card.locator("#statistics")).toHaveCSS("border-top-width", "0px");
  const table = card.locator(".stats-table");
  const column = table.getByRole("columnheader", { name: /^career$/i });
  await expect(column).toHaveCSS("text-align", "center");
  await expect(table.getByRole("rowheader").first()).toHaveCSS("text-align", "center");
  const primaryNumber = table.locator(".metric-number").first();
  await expect(primaryNumber).toHaveCSS("font-family", scoreFamily);
  const clubCard = page.locator('[data-comparison-card="club"]');
  await clubCard.locator("summary").click();
  const clubNumber = clubCard.locator("tbody td").first();
  await expect(clubNumber).toBeVisible();
  for (const property of ["font-family", "font-weight", "font-size", "line-height", "letter-spacing"]) {
    const reference = await clubNumber.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
    await expect(primaryNumber).toHaveCSS(property, reference);
  }
  await expect(primaryNumber).toHaveCSS("font-size", await page.evaluate(() => innerWidth <= 580 ? "12px" : "14px"));

  for (const path of ["/", "/players/messi", "/club-stats/2012-2013", "/scoring-calculator", "/insights", "/404", "/maintenance"]) {
    if (path !== "/") await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const family = (value: string) => value.split(",")[0].trim().replace(/["']/g, "");
      const numbers = [...document.querySelectorAll("body *")].filter(el =>
        el.getClientRects().length && [...el.childNodes].some(node =>
          node.nodeType === Node.TEXT_NODE && /\d/.test(node.textContent || ""),
        ),
      );
      return {
        loaded: [...document.fonts].some(font => family(font.family) === "Exo 2" && font.status === "loaded"),
        count: numbers.length,
        mismatches: numbers.filter(el => family(getComputedStyle(el).fontFamily) !== "Exo 2")
          .map(el => el.textContent?.slice(0, 50)),
      };
    });
    expect(result.loaded, path).toBe(true);
    expect(result.count, path).toBeGreaterThan(0);
    expect(result.mismatches, path).toEqual([]);
  }
});

test("stat update dates appear only in the footer", async ({ page }) => {
  for (const path of ["/", "/free-kicks", "/penalties", "/players/messi", "/seasons", "/scoring-calculator"]) {
    await page.goto(path);
    if (path === "/") {
      await showStats(page);
      await page.locator('[data-comparison-card="club"] summary').click();
    }
    const footer = page.locator("footer .footer-update");
    await expect(footer).toHaveAttribute("href", "/updates");
    await expect(footer.locator("time")).toHaveText(/^\d{1,2} [A-Za-z]+ \d{4}$/);
    const main = page.locator("main");
    await expect(main.locator("time")).toHaveCount(0);
    await expect(main).not.toContainText(/(?:Updated(?: through)?|Verified records to|Through|Source reviewed|Data cutoff:)\s*\d{1,2} [A-Za-z]+ \d{4}/i);
    for (const note of await main.locator(".metric-coverage").allTextContents()) {
      expect(note).toMatch(/^(Partial coverage|Earlier records only)$/);
    }
  }
});
