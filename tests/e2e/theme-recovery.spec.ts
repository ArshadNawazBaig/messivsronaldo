import { expect, test } from "@playwright/test";

test("404 fallbacks ignore old light preferences without React script or hydration errors", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    // A 404 document produces an expected network message, not a React error.
    if (message.type() === "error" && !/^Failed to load resource: the server responded with a status of 404/.test(message.text())) errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem("rivalry-theme", "light"));
  for (const path of ["/404", "/this-page-does-not-exist", "/players/not-a-player", "/seasons/no-such-year", "/insights/no-such-article", "/unknown/nested/page"]) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { name: "A little wide of the mark." })).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
    expect(errors, path).toEqual([]);
  }
  await page.getByRole("link", { name: "Back to the overview" }).click();
  await expect(page.locator('[data-comparison-card="career"]')).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  expect(errors).toEqual([]);
});

test("initial HTML omits the theme switcher and keeps structured data", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).not.toContain("rivalry-theme-init");
  expect(html).not.toContain("data-theme=");
  expect(html).toContain('type="application/ld+json"');
});

test("client navigation into and out of a 404 stays dark without script warnings", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && !/^Failed to load resource: the server responded with a status of 404/.test(message.text())) errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem("rivalry-theme", "light"));
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  // Use Next's exposed app router so the fallback is mounted through client
  // navigation, rather than making another full-document page.goto request.
  await page.evaluate(() => {
    const next = (window as unknown as { next: { router: { push: (path: string) => void } } }).next;
    next.router.push("/missing-page-client-navigation");
  });
  await expect(page.getByRole("heading", { name: "A little wide of the mark." })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");

  await page.getByRole("navigation", { name: "Footer navigation" }).getByRole("link", { name: "Terms of use" }).click();
  await expect(page.getByRole("heading", { name: "Terms of use." })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  expect(errors).toEqual([]);
});

test("404 recovery still works when browser storage is unavailable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } });
  });
  await page.goto("/404", { waitUntil: "networkidle" });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  expect(errors).toEqual([]);
});

test("all main comparison titles match 2026 Highlights", async ({ page }) => {
  await page.goto("/");
  const titles = page.locator('[data-comparison-card] h2').or(
    page.locator(".section-title-row h2").filter({ hasText: /^2026 highlights$/i }),
  );
  const styles = await titles.evaluateAll(async headings => {
    await document.fonts.ready;
    return headings.map(h => {
      const name = h.textContent?.trim().toLowerCase();
      const { fontFamily, fontWeight, fontStyle, fontSize, letterSpacing, lineHeight, textTransform } = getComputedStyle(h);
      return { name, style: { fontFamily, fontWeight, fontStyle, fontSize, letterSpacing, lineHeight, textTransform } };
    });
  });
  const reference = styles.find(h => h.name === "2026 highlights");
  expect(reference?.style.fontSize).toBe(await page.evaluate(() => innerWidth <= 720 ? "22px" : "24px"));
  expect(styles.some(h => h.name === "head to head")).toBe(true);
  for (const title of styles) expect(title.style, title.name).toEqual(reference!.style);
});

test("headings use the italic display face and saved light settings are ignored", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("rivalry-theme", "light"));
  for (const path of ["/", "/players/messi", "/club-stats/2012-2013", "/insights", "/insights/ballon-dor-2026-contenders-stats", "/scoring-calculator", "/football-quiz", "/admin", "/404", "/maintenance"]) {
    await page.goto(path);
    await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
    await expect(page.locator("h1").first()).toBeVisible();
    const mismatches = await page.evaluate(async () => {
      await document.fonts.ready;
      const family = getComputedStyle(document.body).getPropertyValue("--font-headline").split(",")[0].trim().replace(/["']/g, "") || "RivalryHeading";
      const headings = document.querySelectorAll('h1,h2,h3,h4,h5,h6,caption,[role="heading"],[data-heading]');
      return [...headings].filter(heading => {
        const style = getComputedStyle(heading);
        return !style.fontFamily.includes(family) || style.fontStyle !== "italic" || style.fontWeight !== "800" || style.textTransform !== "uppercase";
      }).map(h => h.textContent?.slice(0, 60));
    });
    expect(mismatches, path).toEqual([]);
  }
});
