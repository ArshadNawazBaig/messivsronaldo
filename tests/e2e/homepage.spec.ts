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

test("comparison card stars follow the selected units and mark both players on ties", async ({ page }) => {
  await page.goto("/");
  const career = primaryCard(page);
  const stars = (id: string) => career.locator(`[data-stat="${id}"]`).getByRole("img");
  await expect(stars("goals")).toHaveAccessibleName(/Ronaldo leads goals/);
  await expect(stars("assists")).toHaveAccessibleName(/Messi leads assists/);
  await expect(stars("appearances")).toHaveCount(0);
  await expect(stars("contributions")).toHaveAccessibleName(/Messi leads goals \+ assists/);
  await expect(stars("non-penalty-goals")).toHaveAccessibleName(/Messi leads non-penalty goals/);
  await expect(stars("hatTricks")).toHaveAccessibleName(/Ronaldo leads hat-tricks/);

  await career.getByRole("button", { name: "Per 90" }).click();
  await expect(stars("goals")).toHaveAccessibleName(/Messi leads goals/);
  await expect(stars("hatTricks")).toHaveAccessibleName(/Messi leads hat-tricks/);
  const worldCup = page.locator('[data-comparison-card="world-cup"]');
  await expect(worldCup.getByRole("img", { name: /is tied for hat-tricks/ })).toHaveCount(2);

  const meetings = page.locator('[data-comparison-card="head-to-head"]');
  await meetings.getByRole("button", { name: "Per 90" }).click();
  await expect(meetings.locator('[data-stat="goals"] b')).toHaveText(["0.630", "0.629"]);
  await expect(meetings.locator('[data-stat="goals"][data-player="messi"]').getByRole("img")).toBeVisible();
});

test("the stacked comparisons have independent units and full-screen stats", async ({ page, request }) => {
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
  const trigger = club.getByRole("button", { name: "All stats for Club career" });
  await trigger.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Club career stats" });
  const values = sheet.locator('[data-metric="goals"] .metric-number');
  await expect(sheet.getByRole("button", { name: "Per 90" })).toHaveAttribute("aria-pressed", "true");
  await expect(values).toHaveText(["messi", "ronaldo"].map(id => (90 * comparison.goals[id] / comparison.minutes[id]).toFixed(2)));
  await expect(career.getByRole("table")).toBeHidden();
  await sheet.getByRole("button", { name: "Totals" }).click();
  await expect(values).toHaveText([String(comparison.goals.messi), String(comparison.goals.ronaldo)]);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(club.locator('[data-stat="goals"] b')).toHaveText([String(comparison.goals.messi), String(comparison.goals.ronaldo)]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the stats sheet mirrors values and labels under each player at each screen size", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const sheet = await showStats(page);
  await page.evaluate(() => document.fonts.ready);
  await expect(sheet.locator(".comparison-legend")).toHaveCount(0);
  await expect(sheet.getByRole("columnheader")).toHaveText(["Lionel Messi", "Totals", "Cristiano Ronaldo"]);
  const cards = sheet.locator("tr[data-metric]");
  const firstEight = await cards.evaluateAll(rows => rows.slice(0, 8).map(row => row.getAttribute("data-metric")));
  expect(firstEight).toEqual([
    "goals", "assists", "appearances", "minutes",
    "goals-per-game", "minutes-per-goal", "minutes-per-contribution", "hatTricks",
  ]);
  const card = (id: string) => sheet.locator(`[data-metric="${id}"]`);
  await expect(card("goals").getByRole("img", { name: /Ronaldo leads goals/ })).toBeVisible();
  await expect(card("assists").getByRole("img", { name: /Messi leads assists/ })).toBeVisible();
  await expect(card("minutes").getByRole("img")).toHaveCount(0);
  await expect(card("appearances").getByRole("img")).toHaveCount(0);
  const interval = card("minutes-per-contribution");
  await expect(interval.locator(".metric-number")).toHaveText(["71.6", "88.2"]);
  await expect(interval.getByRole("img", { name: /Messi leads .*lower is better/ })).toBeVisible();
  for (const [width, columns] of [[320, 2], [390, 2], [768, 3], [1280, 4]]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await cards.evaluateAll(rows => {
      const top = rows[0].getBoundingClientRect().top;
      return {
        columns: rows.filter(row => row.getBoundingClientRect().top === top).length,
        fits: rows.every(row => {
          const band = row.getBoundingClientRect();
          const cells = [...row.querySelectorAll("td")];
          const [left, right] = cells.map(cell => cell.getBoundingClientRect());
          const labels = cells.map(cell => cell.querySelector('[aria-hidden="true"]')?.textContent);
          return labels[0] && labels[0] === labels[1] &&
            Math.abs((left.left - band.left) - (band.right - right.right)) < 1 &&
            left.right <= right.left && left.top === right.top && left.left >= 0 && right.right <= innerWidth &&
            cells.every((cell, i) => cell.textContent?.includes(i === 0 ? "Messi" : "Ronaldo") &&
              cell.scrollWidth <= cell.clientWidth + 1);
        }),
      };
    });
    expect(layout, String(width)).toEqual({ columns, fits: true });
  }
  await sheet.getByRole("button", { name: "Goal types & set pieces" }).click();
  await expect(interval).toHaveCount(0);
  await expect(card("hatTricks")).toBeVisible();
});

test("All stats slides up from the bottom and back down on close", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  // Sample the motion without depending on the browser's frame rate.
  await page.addStyleTag({ content: '[role="dialog"][aria-modal="true"] { animation-play-state: paused !important; }' });
  const sheet = await showStats(page);
  const sample = () => sheet.evaluate(el => {
    const [animation] = el.getAnimations();
    const duration = Number(animation.effect!.getComputedTiming().duration);
    const positions = [0, 0.5].map(progress => {
      animation.currentTime = duration * progress;
      const { x, y, height } = el.getBoundingClientRect();
      return { x, y: y / height };
    });
    animation.play();
    return { duration, positions };
  });
  const opening = await sample();
  const [bottom, rising] = opening.positions;
  expect(opening.duration).toBeGreaterThan(0);
  expect(bottom).toEqual({ x: 0, y: 1 });
  expect(rising.x).toBe(0);
  expect(rising.y).toBeGreaterThan(0);
  expect(rising.y).toBeLessThan(1);
  await sheet.getByRole("button", { name: "Close statistics" }).click();
  const closing = await sample();
  const [top, falling] = closing.positions;
  expect(closing.duration).toBe(opening.duration);
  expect(top).toEqual({ x: 0, y: 0 });
  expect(falling.x).toBe(0);
  expect(falling.y).toBeGreaterThan(0);
  expect(falling.y).toBeLessThan(1);
  await expect(sheet).toBeHidden();
});

test("All stats fills the viewport, scrolls independently and returns to its trigger", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/international"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const trigger = page.getByRole("button", { name: /^All stats for / }).first();
    await trigger.evaluate(button => button.scrollIntoView({ block: "center", behavior: "instant" }));
    const start = await page.evaluate(() => scrollY);
    await trigger.click();
    const sheet = page.getByRole("dialog", { name: /stats$/i });
    await expect(sheet).toHaveAttribute("aria-modal", "true");
    await expect(sheet).toHaveCSS("animation-name", "none");
    const close = sheet.getByRole("button", { name: "Close statistics" });
    await expect(close).toBeFocused();
    expect(await sheet.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
    const area = sheet.getByRole("region", { name: "Statistics", exact: true });
    await area.evaluate(el => { el.scrollTop = el.scrollHeight; });
    expect(await area.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await expect(area.locator("tr[data-metric]").last()).toBeInViewport();
    await expect(sheet.getByText("Share on Social", { exact: true })).toBeInViewport();
    await close.click();
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(start);
  }
});

test("the site search shortcut releases the stats sheet before searching", async ({ page }) => {
  await page.goto("/");
  const sheet = await showStats(page);
  await sheet.getByRole("button", { name: "Close statistics" }).press("Control+k");
  const search = page.getByRole("textbox", { name: "Search pages" });
  await expect(search).toBeFocused();
  await expect(sheet).toBeHidden();
  await search.click();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
});

test.describe("All stats without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the homepage disclosure and comparison page link still reach the tables", async ({ page }) => {
    await page.goto("/");
    const card = primaryCard(page);
    await card.locator("summary").click();
    await expect(card.getByRole("table")).toBeVisible();
    await page.goto("/international");
    await page.getByRole("link", { name: "All stats", exact: true }).click();
    await expect(page).toHaveURL(/#statistics$/);
    await expect(page.locator("#statistics table")).toBeInViewport();
  });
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

test("the homepage timeline starts open and can be toggled with the keyboard", async ({ page }) => {
  await page.goto("/");
  const timeline = page.locator(".comparison-timeline");
  const summary = timeline.locator("summary");
  const chart = timeline.locator("[data-interactive-chart]");
  await expect(chart).toBeVisible();
  await summary.press("Enter");
  await expect(chart).toBeHidden();
  await summary.press("Enter");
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
  const table = card.getByRole("table");
  await expect(table.getByRole("rowheader").first()).toHaveCSS("text-align", "center");
  const primaryNumber = table.locator(".metric-number").first();
  await expect(primaryNumber).toHaveCSS("font-family", scoreFamily);
  expect(await primaryNumber.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(21);
  const typography = await primaryNumber.evaluate(el => {
    const properties = ["font-family", "font-weight", "font-size", "line-height", "letter-spacing"];
    return Object.fromEntries(properties.map(property => [property, getComputedStyle(el).getPropertyValue(property)]));
  });
  await page.getByRole("button", { name: "Close statistics" }).click();
  const clubCard = page.locator('[data-comparison-card="club"]');
  await clubCard.getByRole("button", { name: "All stats for Club career" }).click();
  const clubNumber = clubCard.locator(".metric-number").first();
  await expect(clubNumber).toBeVisible();
  for (const [property, value] of Object.entries(typography)) {
    await expect(clubNumber).toHaveCSS(property, value);
  }
  await page.getByRole("button", { name: "Close statistics" }).click();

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
      const sheet = await showStats(page);
      await expect(sheet.locator("time")).toHaveCount(0);
      await sheet.getByRole("button", { name: "Close statistics" }).click();
      await page.getByRole("button", { name: "All stats for Club career" }).click();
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
