import { primaryCard, showStats } from "./comparison-helpers";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function chooseOption(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}


test("server markup hydrates without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  for (const route of ["/", "/honours", "/seasons", "/players/messi"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  }
  expect(errors).toEqual([]);
});

test("header, footer and menu follow the main content edges", async ({ page }) => {
  for (const path of ["/", "/goals", "/players/messi"]) {
    await page.goto(path);
    const body = await page.locator("main .page-container").boundingBox();
    for (const selector of [".rivalry-bar", ".site-footer", ".footer-bottom"]) {
      const box = await page.locator(selector).boundingBox();
      expect(box!.x, selector).toBeCloseTo(body!.x, 0);
      expect(box!.width, selector).toBeCloseTo(body!.width, 0);
    }

    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = await page.locator("#main-navigation").boundingBox();
    expect(menu!.x + menu!.width).toBeCloseTo(body!.x + body!.width, 0);
    expect(menu!.x).toBeGreaterThanOrEqual(body!.x - 0.5);
  }
});

test("Blog stays in the top bar and links articles back to the reading room", async ({ page, isMobile }) => {
  await page.setViewportSize({ width: isMobile ? 320 : 761, height: 800 });
  await page.goto("/insights/why-assist-totals-differ");
  const bar = page.locator(".rivalry-bar");
  const blog = bar.getByRole("link", { name: "Blog", exact: true });
  await expect(blog).toHaveAttribute("href", "/insights");
  await expect(blog).toHaveAttribute("aria-current", "location");
  await expect(blog).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => document.fonts.ready);
  const bounds = (await bar.boundingBox())!;
  const link = (await blog.boundingBox())!;
  expect(link.y + link.height).toBeLessThanOrEqual(bounds.y + bounds.height);
  expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await blog.click();
  await expect(page).toHaveURL(/\/insights$/);
  await expect(blog).toHaveAttribute("aria-current", "page");
  await expect(page.locator('main a[href="/insights/why-assist-totals-differ"]').first()).toBeVisible();
});

test("mobile shortcuts and More stay flush with the bottom on scroll and resize", async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile, "The desktop links are in the header.");
  if (browserName === "chromium") {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: 34 } });
  }
  await page.goto("/");
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
  const nav = page.getByRole("navigation", { name: "Comparisons", exact: true });
  const more = page.getByRole("button", { name: "Open menu" });
  const checkPosition = async () => {
    const bar = (await nav.boundingBox())!;
    const button = (await more.boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(bar.x).toBe(0);
    expect(bar.width).toBeCloseTo(width, 0);
    expect(bar.y + bar.height).toBeCloseTo(height, 0);
    expect(button.y + button.height).toBeCloseTo(height, 0);
    const icon = (await more.locator("svg").boundingBox())!;
    expect(icon.y).toBeCloseTo((await nav.locator("svg").first().boundingBox())!.y, 0);
    if (browserName === "chromium") expect(icon.y + icon.height).toBeLessThan(height - 34);
    return bar;
  };
  await checkPosition();
  await page.setViewportSize({ width: 360, height: 568 });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  const bar = await checkPosition();
  const footer = (await page.locator(".footer-bottom").boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual(bar.y);
  const backToTop = page.getByRole("button", { name: "Back to top" });
  await expect(backToTop).toBeVisible();
  const topButton = (await backToTop.boundingBox())!;
  expect(topButton.y + topButton.height).toBeLessThan(bar.y);
  const update = (await page.locator(".footer-update").boundingBox())!;
  expect(update.x + update.width).toBeLessThan(topButton.x);
  await more.tap();
  await expect(backToTop).toBeHidden();
  const menu = (await page.locator("#main-navigation").boundingBox())!;
  expect(menu.y + menu.height).toBeLessThan(bar.y);
});

test("Back to top scrolls smoothly, restores focus and respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Back to top" });
  const scroll = (top: number) => page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), top);
  await expect(button).toBeHidden();
  await scroll(100);
  await expect(button).toBeHidden();
  await scroll(300);
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS("position", "fixed");
  const position = await button.boundingBox();
  await scroll(1700);
  expect(await button.boundingBox()).toEqual(position);
  // Check motion during the trip. An instant jump also finishes at zero.
  const progress = await page.evaluateHandle(() => {
    const start = window.scrollY;
    const positions = new Set<number>();
    function record() {
      if (window.scrollY <= 0) window.removeEventListener("scroll", record);
      else if (window.scrollY < start) positions.add(window.scrollY);
    }
    window.addEventListener("scroll", record, { passive: true });
    return positions;
  });
  await button.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(await progress.evaluate(positions => positions.size)).toBeGreaterThan(1);
  await progress.dispose();
  await expect(button).toBeHidden();
  await expect(page.locator("#main-content")).toBeFocused();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/goals");
  await scroll(750);
  await button.press("Enter");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(button).toBeHidden();
});

test("statistics are available in HTML without JavaScript", async ({ request }) => {
  const response = await request.get("/champions-league");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain("140"); expect(html).toContain("129");
  expect(html).toContain("Champions League"); expect(html).toContain('type="application/ld+json"');
  expect(html).toContain('rel="canonical"'); expect(html).toContain("noindex");
});
test("comparison changes, plain statistic labels, and share state survive reload", async ({ page }) => {
  await page.goto("/");
  const goals = primaryCard(page).locator('[data-stat="goals"] b');
  await showStats(page);
  await page.getByRole("button", { name: "Champions League", exact: true }).click();
  await expect(goals.first()).toHaveText("129");
  await expect(goals.last()).toHaveText("140");
  await expect(page.getByRole("rowheader", { name: "Assists", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog", { name: /stats$/i }).locator("tbody button")).toHaveCount(0);
  await expect(page.locator(".source-dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Options", exact: true }).click();
  await page.getByRole("radio", { name: "Goals per appearance", exact: true }).check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(goals.first()).toHaveText("0.79");
  await page.reload();
  await expect(goals.first()).toHaveText("0.79");
  await expect(goals.last()).toHaveText("0.77");
  await page.getByRole("button", { name: "Career", exact: true }).click();
  await expect(goals.first()).toHaveText("0.79");
  await expect(page).toHaveURL(/mode=per-game/);
});
test("search navigates to editorial content and stays dark across reloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search the site" }).click();
  await page.getByRole("textbox", { name: "Search pages" }).fill("assist");
  await page.getByRole("dialog").getByRole("link", { name: "Understanding assists" }).click();
  await expect(page).toHaveURL(/\/assists$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Messi vs Ronaldo Career Assists & Goal Contributions");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
});
test("support form retains a failed report and confirms only after a successful response", async ({ page }) => {
  await page.route("**/api/support", route => {
    expect(route.request().postDataJSON().category).toBe("rights");
    return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Unavailable" }) });
  });
  await page.goto("/contact");
  const category = page.getByRole("combobox", { name: "What is your message about?" });
  await category.click();
  await page.getByRole("option", { name: "Image rights", exact: true }).click();
  await page.getByLabel("Page or comparison (optional)").fill("Champions League");
  await page.getByLabel("Supporting source URL (optional)").fill("https://www.uefa.com/");
  const details = "Please check the coverage and definition of this statistic.";
  await page.getByLabel("What should we look at?").fill(details);
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.locator(".correction-form").getByRole("alert")).toContainText("could not be saved");
  await expect(page.getByLabel("What should we look at?")).toHaveValue(details);
  await expect(category).toContainText("Image rights");
  await page.unroute("**/api/support");
  await page.route("**/api/support", route => {
    expect(route.request().postDataJSON().category).toBe("rights");
    return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ id: "synthetic-reference" }) });
  });
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByRole("status")).toContainText("synthetic-reference");
  await expect(page.getByLabel("What should we look at?")).toHaveValue("");
  await expect(category).toContainText("Data correction");
});
test("routes, metadata endpoints and invalid scopes have correct behavior", async ({ request }) => {
  for (const path of ["/", "/2026", "/clubs", "/world-cup", "/head-to-head", "/penalties", "/free-kicks", "/hat-tricks", "/league", "/european-clubs", "/copa-america-vs-euros", "/seasons/2026", "/seasons/2025", "/compare", "/goals", "/champions-league", "/la-liga", "/international", "/honours", "/methodology", "/insights", "/insights/why-assist-totals-differ", "/players/messi", "/players/ronaldo", "/about", "/privacy", "/credits", "/sitemap.xml", "/robots.txt", "/llms.txt", "/opengraph-image"]) expect((await request.get(path)).status(), path).toBe(200);
  expect((await request.get("/this-page-does-not-exist")).status()).toBe(404);
  expect((await request.get("/players/not-a-player")).status()).toBe(404);
  expect((await request.get("/api/comparison/invalid")).status()).toBe(404);
  const json = await (await request.get("/api/comparison/career")).json();
  expect(json.live).toBe(false); expect(json.coverageEnds).toBe("2026-12-12");
  expect(json.sourcesReviewed).toBe("2026-12-13");
});
test("pages fit the viewport and chart switches to annual data", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#page-introduction img").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "By year", exact: true }).click();
  await expect(page.getByRole("img", { name: "Annual Ballon d’Or awards, 2008 to 2026" })).toBeVisible();
  const award = page.locator(".award-chart");
  await expect(award.getByRole("slider")).toHaveCount(0);
  await expect(award.locator("details")).toHaveCount(0);
  const plot = award.getByRole("img");
  await plot.focus();
  await plot.press("Home");
  await expect(plot).toHaveAccessibleDescription(/2008: Messi 0, Ronaldo 1/);
  await plot.press("End");
  await expect(plot).toHaveAccessibleDescription(/2026: Messi 0, Ronaldo 0/);
  for (const path of ["/methodology", "/honours", "/players/messi", "/players/ronaldo", "/insights", "/vote"]) {
    await page.goto(path);
    const portraits = page.locator("#page-introduction img");
    await expect(portraits).toHaveCount(path.startsWith("/players/") ? 1 : 2);
    await portraits.evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
  }
});
test("season selections use weighted rates and keep competition state", async ({ page }) => {
  await page.goto("/seasons/2013-14");
  await expect(page.locator("[data-focus-score]").first()).toHaveText("28");
  await expect(page.locator("[data-focus-score]").last()).toHaveText("31");
  await page.getByRole("checkbox", { name: "Per appearance" }).check();
  await expect(page.locator("[data-focus-score]").first()).toHaveText("0.90");
  await page.getByRole("button", { name: "Champions League", exact: true }).click();
  await chooseOption(page, "Season", "2013/14");
  await expect(page).toHaveURL(/seasons\/2013-14/);
  await expect(page.locator("[data-focus-score]").last()).toHaveText("1.55");
  await page.reload();
  await expect(page.locator("[data-focus-score]").last()).toHaveText("1.55");
});
test("the homepage passes automated accessibility checks under both system color schemes", async ({ page }) => {
  await page.goto("/");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(results.violations).toEqual([]);
  }
});
test("menu labels fit their column on the first frame a group opens", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  // Measure before a late icon can move the labels out of the narrow icon column.
  const labels = await page.locator("#nav-trigger-years").evaluate(async (trigger: HTMLButtonElement) => {
    trigger.click();
    await new Promise(requestAnimationFrame);
    return Array.from(document.querySelectorAll("#nav-panel-years a > span"), label => ({
      text: label.textContent,
      fits: label.clientWidth > 0 && label.scrollWidth <= label.clientWidth + 1,
    }));
  });
  expect(labels.length).toBeGreaterThan(0);
  expect(labels.filter(label => !label.fits)).toEqual([]);
});

test("website navigation opens from the top and supports keyboard navigation", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Main navigation", exact: true });
  await expect(page.getByRole("link", { name: "The Rivalry home", exact: true })).toBeVisible();
  await expect(page.locator(".site-body")).toHaveCSS("margin-left", "0px");
  await expect(navigation).not.toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(navigation).toBeVisible();
  await expect(page.getByRole("button", { name: /toggle light or dark theme/i })).toHaveCount(0);
  expect(await page.locator("#main-navigation").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const years = navigation.getByRole("button", { name: "Years & seasons", exact: true });
  await years.focus();
  await page.keyboard.press("ArrowDown");
  await expect(navigation.getByRole("link", { name: "2026 stats" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(navigation.getByRole("link", { name: "Years & seasons", exact: true })).toBeFocused();
  await page.keyboard.press("End");
  await expect(navigation.getByRole("link", { name: "Club seasons" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(navigation.getByRole("link", { name: "2026 stats" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(navigation.getByRole("link", { name: "Club seasons" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(navigation.getByRole("link", { name: "2026 stats" })).toBeFocused();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowUp");
  await expect(navigation.getByRole("link", { name: "Club seasons" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(years).toHaveAttribute("aria-expanded", "false");
  await years.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Escape");
  await expect(years).toBeFocused();
  await expect(years).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await expect(navigation).not.toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await years.click();
  await navigation.getByRole("link", { name: "Years & seasons", exact: true }).click();
  await expect(page).toHaveURL(/\/seasons$/);
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Open menu" }).click();
  await years.click();
  await expect(navigation.getByRole("link", { name: "Years & seasons", exact: true })).toHaveAttribute("aria-current", "page");
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  const header = await page.locator(".rivalry-header").boundingBox();
  await page.mouse.click(8, header!.y + header!.height + 8);
  await expect(page.locator("#nav-trigger-years")).toHaveAttribute("aria-expanded", "false");
  await expect(navigation).not.toBeVisible();
});


test("2026 comparison, per-90 display and detailed scoring filters persist", async ({ page }) => {
  await page.goto("/");
  const goals = primaryCard(page).locator('[data-stat="goals"] b');
  await showStats(page);
  await expect(goals.first()).toHaveText("937");
  await expect(goals.last()).toHaveText("989");
  await page.getByRole("button", { name: "2026", exact: true }).click();
  await expect(goals.first()).toHaveText("41");
  await page.getByRole("button", { name: "Options", exact: true }).click();
  await page.getByRole("radio", { name: "Goals per 90 minutes", exact: true }).check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(goals.first()).toHaveText("0.87");
  await page.getByRole("button", { name: "Goal types & set pieces", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("rowheader", { name: "Penalty goals", exact: true })).toBeVisible();
  await chooseOption(page, "More comparisons", "World Cup");
  await page.getByRole("button", { name: "Options", exact: true }).click();
  await page.getByRole("radio", { name: "Total goals", exact: true }).check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(goals.first()).toHaveText("21");
  await expect(goals.last()).toHaveText("11");
  await page.goto("/penalties");
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("rowheader", { name: "Assists", exact: true })).toBeVisible();
});
test("calendar explorer includes current years, restores filters and handles no appearances", async ({ page }) => {
  await page.goto("/seasons");
  await expect(page.locator("[data-focus-score]").first()).toHaveText("937");
  await expect(page.locator("[data-focus-score]").last()).toHaveText("989");
  await expect(page.locator(".year-table tbody tr")).toHaveCount(25);
  await expect(page.locator(".year-table thead th")).toHaveText(["YEAR", "MESSI", "RONALDO", "DIFFERENCE"]);
  await expect(page.locator("#page-introduction img")).toHaveCount(2);
  await expect(page.locator(".calendar-matchup h2")).toContainText("All years · 2002–2026 · Club + country");
  await expect(page.locator('.calendar-matchup [data-player="messi"]')).toContainText("1,187 appearances · 97,681 minutes");
  await chooseOption(page, "Calendar statistic", "Goals + assists");
  await expect(page.locator("[data-focus-score]")).toHaveText(["1,365", "1,251"]);
  await chooseOption(page, "Calendar statistic", "Appearances");
  await expect(page.locator("[data-focus-score]")).toHaveText(["1,187", "1,349"]);
  await expect(page.getByRole("checkbox", { name: "Per 90 minutes" })).toBeDisabled();
  await chooseOption(page, "Calendar statistic", "Assists");
  await page.getByRole("button", { name: "Club", exact: true }).click();
  await chooseOption(page, "Calendar year", "2025");
  await expect(page.locator("[data-focus-score]").first()).toHaveText("25");
  await page.reload();
  await expect(page.locator("[data-focus-score]").last()).toHaveText("4");
  await page.getByRole("checkbox", { name: "Per 90 minutes" }).check();
  await chooseOption(page, "Calendar year", "2002");
  await expect(page.locator("[data-focus-score]").first()).toHaveText("—");
  await expect(page.getByRole("button", { name: /download/i })).toHaveCount(0);
  await chooseOption(page, "Calendar year", "All years · 2002–2026");
  await chooseOption(page, "Calendar statistic", "Goals");
  await page.getByRole("button", { name: "Club + country", exact: true }).click();
  await expect(page.locator("[data-focus-score]")).toHaveText(["0.86", "0.81"]);
  await page.reload();
  await expect(page.locator("[data-focus-score]")).toHaveText(["0.86", "0.81"]);
  await page.getByRole("checkbox", { name: "Per 90 minutes" }).uncheck();
  await expect(page.locator("[data-focus-score]")).toHaveText(["937", "989"]);
});


test("all-years cards sum each scope and weight per-90 rates by combined minutes", async ({ page }) => {
  await page.goto("/seasons");
  const scores = page.locator("[data-focus-score]");
  const rate = page.getByRole("checkbox", { name: "Per 90 minutes" });
  async function tableTotals() {
    return page.locator(".year-table tbody tr").evaluateAll(rows => rows.reduce((totals, row) => {
      const cells = row.querySelectorAll("td");
      return totals.map((total, player) => total + Number(cells[player].textContent!.replaceAll(",", "")));
    }, [0, 0]));
  }
  for (const scope of ["Club + country", "Club", "Country", "League"]) {
    await rate.uncheck();
    await page.getByRole("button", { name: scope, exact: true }).click();
    await chooseOption(page, "Calendar statistic", "Goals");
    const goals = await tableTotals();
    await expect(scores).toHaveText(goals.map(value => value.toLocaleString("en-US")));
    await chooseOption(page, "Calendar statistic", "Minutes played");
    const minutes = await tableTotals();
    await expect(scores).toHaveText(minutes.map(value => value.toLocaleString("en-US")));
    await chooseOption(page, "Calendar statistic", "Goals");
    await rate.check();
    await expect(scores).toHaveText(goals.map((value, player) => (value * 90 / minutes[player]).toFixed(2)));
  }
});

test("expanded year, club, honours and tournament pages remain accessible", async ({ page }) => {
  for (const route of ["/seasons", "/clubs", "/honours", "/world-cup"]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(results.violations, route).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route).toBe(true);
  }
});


test("custom dropdown supports keyboard selection, dismissal, long lists and accessible open menus", async ({ page }) => {
  await page.goto("/");
  const goals = primaryCard(page).locator('[data-stat="goals"] b');
  await primaryCard(page).getByRole("button", { name: /^All stats for / }).press("Enter");
  const scope = page.getByRole("combobox", { name: "More comparisons", exact: true });
  await scope.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.locator(".site-body")).toHaveAttribute("inert", "");
  await expect(page.getByRole("option", { name: "Career", exact: true })).toBeFocused();
  await page.keyboard.press("i");
  // Radix schedules typeahead focus; wait for it before confirming the option.
  await expect(page.getByRole("option", { name: "International", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(scope).toHaveText("International");
  await expect(goals.first()).toHaveText("126");
  await scope.click();
  await page.keyboard.press("Escape");
  await expect(scope).toBeFocused();
  await expect(page.locator(".site-body")).not.toHaveAttribute("inert");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await scope.click();
  await page.getByRole("dialog", { name: /career stats/i, includeHidden: true }).locator("h2").first().click({ force: true });
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.goto("/seasons");
  await chooseOption(page, "Calendar year", "2002");
  await expect(page).toHaveURL(/seasons\/2002/);
  const year = page.getByRole("combobox", { name: "Calendar year", exact: true });
  await expect(year).toHaveText("2002");
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
    await year.click();
    await expect(page.getByRole("option", { name: "2002", exact: true })).toHaveAttribute("aria-selected", "true");
    const box = await page.getByRole("listbox").boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press("Escape");
  }
});
