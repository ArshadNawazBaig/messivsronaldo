import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Scope } from "../../src/lib/football";

test("About explains the published career figures and credits only the publication", async ({ page, request }) => {
  const response = await request.get("/api/comparison/career");
  expect(response.ok()).toBe(true);
  const { goals, minutes } = (await response.json()).comparison as Scope;
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "About The Rivalry", level: 1 })).toBeVisible();

  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(text => JSON.parse(text));
  const publisher = schemas.find(node => node["@type"] === "WebSite").publisher;
  expect(publisher).toMatchObject({ "@type": "Organization", name: "The Rivalry" });
  expect(schemas.find(node => node["@type"] === "AboutPage").mainEntity).toEqual({ "@id": publisher["@id"] });
  expect(JSON.stringify(schemas)).not.toMatch(/"@type":"Person"|\/about#editor"/);
  await expect(page.locator('[data-editor-profile], a[rel~="me"]')).toHaveCount(0);
  await expect(page.locator(new URL(publisher.publishingPrinciples).hash)).toBeVisible();

  const table = page.getByRole("table", { name: "Senior career scoring comparison" });
  const players = ["messi", "ronaldo"] as const;
  const values = (label: string) => table.getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: label, exact: true }) }).getByRole("cell");
  await expect(values("Goals")).toHaveText(players.map(id => goals[id].toLocaleString("en-US")));
  await expect(values("Minutes played")).toHaveText(players.map(id => minutes[id].toLocaleString("en-US")));
  await expect(values("Goals per 90")).toHaveText(players.map(id => (goals[id] * 90 / minutes[id]).toFixed(2)));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
  await page.getByRole("link", { name: "Send a correction" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test("article and season credits do not send readers to a personal profile", async ({ request }) => {
  for (const path of ["/insights/why-assist-totals-differ", "/seasons/2011-12"]) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(await response.text()).not.toMatch(/\/about#editor\b(?!-)/);
  }
});
