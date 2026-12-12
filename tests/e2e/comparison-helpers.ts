import type { Page } from "@playwright/test";

export function primaryCard(page: Page) {
  return page.locator(".comparison-feed > [data-comparison-card]").first();
}

export async function showStats(page: Page) {
  const details = primaryCard(page).locator("details");
  if (await details.getAttribute("open") === null) await details.locator("summary").click();
}
