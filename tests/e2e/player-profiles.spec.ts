import { expect, test } from "@playwright/test";

test("player profiles mirror their portraits and keep the compare button aligned", async ({ page }) => {
  for (const player of ["messi", "ronaldo"]) {
    await page.goto(`/players/${player}`);
    const hero = page.locator("#page-introduction");
    const button = hero.getByRole("link", { name: player === "messi" ? "Compare with Ronaldo" : "Compare with Messi", exact: true });
    await expect(button).toHaveAttribute("href", "/compare");
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(button).toHaveCSS("border-radius", "100px");
    await expect(button.locator("svg")).toHaveCount(0);
    await expect(button).toHaveCSS("background-color", player === "messi" ? "rgb(4, 125, 128)" : "rgb(214, 25, 92)");
    const [frame, portrait, title, link] = await Promise.all([
      hero.boundingBox(), hero.locator("img").boundingBox(), hero.locator("h1").boundingBox(), button.boundingBox(),
    ]);
    const leftPortrait = player === "messi";
    const contentEdge = (box: NonNullable<typeof frame>) => leftPortrait ? box.x + box.width : box.x;
    expect(contentEdge(title!)).toBeCloseTo(contentEdge(frame!), 0);
    expect(contentEdge(link!)).toBeCloseTo(contentEdge(frame!), 0);
    if (leftPortrait) expect(portrait!.x + portrait!.width).toBeLessThan(title!.x);
    else expect(portrait!.x).toBeGreaterThan(title!.x + title!.width);
  }
});

test("the football rolls across the button center without intercepting clicks", async ({ page, isMobile }) => {
  await page.goto("/players/ronaldo");
  const button = page.getByRole("link", { name: "Compare with Messi", exact: true });
  await button.hover();
  const ballContent = () => button.evaluate(el => getComputedStyle(el, "::after").content);
  if (isMobile) {
    expect(await ballContent()).toBe("none");
  } else {
    const ball = await button.evaluate(el => {
      const roll = el.getAnimations({ subtree: true }).find(a =>
        a instanceof CSSAnimation && a.animationName === "football-roll"
      )!;
      roll.pause();
      const style = getComputedStyle(el, "::after");
      const positions = [.15, .5, .8].map(progress => {
        roll.currentTime = Number(roll.effect!.getTiming().duration) * progress;
        return parseFloat(style.left);
      });
      return { positions, opacity: style.opacity, pointer: style.pointerEvents, top: parseFloat(style.top), height: el.clientHeight };
    });
    expect(ball.positions[0]).toBeLessThan(ball.positions[1]);
    expect(ball.positions[1]).toBeLessThan(ball.positions[2]);
    expect(ball.top).toBeCloseTo(ball.height / 2, 0);
    expect(ball.opacity).toBe("1");
    expect(ball.pointer).toBe("none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await ballContent()).toBe("none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await button.click();
  await expect(page).toHaveURL(/\/compare$/);
});

test("header icons are round and centered and both profile shortcuts use the headline face", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const label of isMobile ? ["Stats by year", "Search the site"] : ["Search the site"]) {
    const icon = page.locator(`.rivalry-tools [aria-label="${label}"]`);
    await expect(icon).toHaveCSS("border-radius", "50%");
    const { width, height, x, y } = await icon.evaluate(control => {
      const box = control.getBoundingClientRect();
      const svg = control.querySelector("svg")!.getBoundingClientRect();
      return { width: box.width, height: box.height, x: svg.left + svg.width / 2 - box.left - box.width / 2, y: svg.top + svg.height / 2 - box.top - box.height / 2 };
    });
    expect(width).toBe(height);
    for (const offset of [x, y]) expect(Math.abs(offset)).toBeLessThan(0.6);
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  const links = page.locator(".mobile-profile-links a");
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveCSS("font-style", "italic");
    await expect(link).toHaveCSS("font-weight", "800");
  }
});

test("search supports shortcuts, browsing, clearing and opening the first match", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search the site" }).click();
  const dialog = page.getByRole("dialog", { name: "Search The Rivalry" });
  const input = dialog.getByRole("textbox");
  await expect(input).toBeFocused();
  await input.press("ArrowDown");
  await expect(dialog.getByRole("link", { name: "Lionel Messi profile" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(input).toBeFocused();
  await dialog.getByRole("button", { name: "Browse all" }).click();
  await expect(dialog.getByRole("link", { name: "Football statistics glossary" })).toBeVisible();
  await input.fill("zzzz-no-match");
  await expect(dialog.getByRole("heading", { name: "No matches found" })).toBeVisible();
  await dialog.getByRole("button", { name: "Clear" }).click();
  await expect(input).toBeFocused();
  await input.fill("head to head");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/head-to-head$/);
  await expect(dialog).toHaveCount(0);
});
