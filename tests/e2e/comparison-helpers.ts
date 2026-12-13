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
  const card = primaryCard(page);
  const sheet = card.getByRole("dialog", { name: /stats$/i });
  if (!await sheet.isVisible()) await card.getByRole("button", { name: /^All stats for / }).click();
  await sheet.waitFor();
  return sheet;
}
