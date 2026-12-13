import type { Locator, Page } from "@playwright/test";

export async function sharedComparison(root: Page | Locator) {
  const href = await root.getByRole("link", { name: "Share on Facebook", exact: true }).getAttribute("href");
  const url = href && new URL(href).searchParams.get("u");
  if (!url) throw new Error("Facebook share link is missing the comparison URL");
  return url;
}

export function primaryCard(page: Page) {
  return page.locator(".comparison-feed > [data-comparison-card]").first();
}

export async function showStats(page: Page) {
  const details = primaryCard(page).locator("details");
  if (await details.getAttribute("open") === null) await details.locator("summary").click();
}
