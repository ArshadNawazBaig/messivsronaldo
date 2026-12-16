import { expect, test } from "@playwright/test";

const article = "/insights/ballon-dor-2026-date-voting-rules";

test("the byline shares the canonical article, headline and cover even from a section link", async ({ page }) => {
  await page.goto(`${article}?utm_source=preview#section-2`);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  const title = await page.locator("h1").textContent();
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const share = page.locator(".article-byline").getByRole("button", { name: "Share article" });
  await share.click();
  const dialog = page.getByRole("dialog", { name: "Share article" });
  await expect(dialog).toBeInViewport({ ratio: 0.99 });
  await expect(dialog.getByRole("button", { name: "Share on Instagram" })).toBeVisible();
  for (const [network, destination, params] of [
    ["Facebook", "https://www.facebook.com/sharer/sharer.php", { u: canonical }],
    ["X (Twitter)", "https://x.com/intent/post", { text: title, url: canonical }],
    ["Pinterest", "https://www.pinterest.com/pin/create/button/", { url: canonical, media: image, description: title }],
    ["WhatsApp", "https://wa.me/", { text: `${title}\n${canonical}` }],
  ] as const) {
    const link = dialog.getByRole("link", { name: `Share on ${network}`, exact: true });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const href = new URL((await link.getAttribute("href"))!);
    expect(href.origin + href.pathname).toBe(destination);
    expect(Object.fromEntries(href.searchParams)).toEqual(params);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(share).toBeFocused();
});

test("copy link gives feedback and offers a selectable link when access is blocked on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/insights/why-assist-totals-differ?utm_campaign=test");
  const url = (await page.locator('link[rel="canonical"]').getAttribute("href"))!;
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (value: string) => {
        if (document.body.dataset.copied) throw new DOMException("Blocked", "NotAllowedError");
        document.body.dataset.copied = value;
      },
    } });
  });
  const trigger = page.getByRole("button", { name: "Share article" });
  const dialog = page.getByRole("dialog", { name: "Share article" });
  const copy = dialog.getByRole("button", { name: "Copy link" });
  await trigger.click();
  await expect(dialog.getByRole("button", { name: "More apps" })).toHaveCount(0);
  await copy.click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", url);
  await expect(dialog.getByRole("button", { name: "Link copied" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close sharing" }).click();
  await trigger.click();
  await copy.click();
  const input = dialog.getByRole("textbox", { name: "Article link" });
  await expect(input).toHaveValue(url);
  await expect(input).toBeFocused();
  await dialog.getByRole("button", { name: "Share on Instagram" }).click();
  await expect(dialog.getByRole("link", { name: "Open Instagram" })).toHaveAttribute("href", "https://www.instagram.com/direct/inbox/");
  await expect(input).toHaveValue(url);
  await expect(dialog).toBeInViewport({ ratio: 0.99 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("more apps shares the article, respects cancellation and offers a fallback on failure", async ({ page }) => {
  await page.goto(article);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", { value: async (data: ShareData) => {
      if (document.body.dataset.shared) throw new DOMException("Blocked", "NotAllowedError");
      document.body.dataset.shared = JSON.stringify(data);
      throw new DOMException("Cancelled", "AbortError");
    } });
  });
  await page.getByRole("button", { name: "Share article" }).click();
  const dialog = page.getByRole("dialog", { name: "Share article" });
  await dialog.getByRole("button", { name: "More apps" }).click();
  expect(JSON.parse((await page.locator("body").getAttribute("data-shared"))!)).toEqual({
    title: await page.locator("h1").textContent(),
    url: await page.locator('link[rel="canonical"]').getAttribute("href"),
  });
  await expect(dialog.getByRole("status")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Copy link" })).toBeVisible();
  await dialog.getByRole("button", { name: "More apps" }).click();
  await expect(dialog.getByRole("status")).toContainText("Copy the link");
});
