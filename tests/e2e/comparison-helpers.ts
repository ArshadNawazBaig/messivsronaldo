import type { Page } from "@playwright/test";

export function primaryCard(page: Page) {
  return page.locator(".comparison-feed > [data-comparison-card]").first();
}

export async function showStats(page: Page) {
  const details = primaryCard(page).locator("details");
  if (await details.getAttribute("open") === null) await details.locator("summary").click();
}

export async function toggleTheme(page: Page) {
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: "Toggle light or dark theme" }).click();
  const close = page.getByRole("button", { name: "Close menu", exact: true });
  if (await close.isVisible()) await close.click();
}
