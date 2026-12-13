import { expect, test } from "@playwright/test";
import { sharedComparison, showStats } from "./comparison-helpers";
import { socialImagePath } from "../../src/lib/social-image";

test("social links share the active filters and exclude unrelated query parameters", async ({ page }) => {
  await page.goto("/?utm_source=preview");
  await showStats(page);
  await page.getByRole("button", { name: "Champions League", exact: true }).click();
  await page.getByRole("button", { name: "Options", exact: true }).click();
  await page.getByRole("radio", { name: "Goals per 90 minutes" }).check();
  await page.getByRole("switch", { name: "Hide tied metrics" }).check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Goal types & set pieces" }).click();

  const group = page.getByRole("group", { name: "Share comparison" });
  await expect(group.locator("a,button")).toHaveCount(5);
  await expect(group.getByRole("button", { name: "Share on Instagram" })).toBeVisible();
  const origin = new URL(page.url()).origin;
  const expected = `${origin}/#scope=champions-league&mode=per-90&view=scoring&different=1`;
  for (const [network, destination, param] of [
    ["Facebook", "https://www.facebook.com/sharer/sharer.php", "u"],
    ["X (Twitter)", "https://x.com/intent/post", "url"],
    ["Pinterest", "https://www.pinterest.com/pin/create/button/", "url"],
    ["WhatsApp", "https://wa.me/", "text"],
  ]) {
    const link = group.getByRole("link", { name: `Share on ${network}`, exact: true });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const share = new URL((await link.getAttribute("href"))!);
    expect(share.origin + share.pathname).toBe(destination);
    expect(share.searchParams.get(param)?.split("\n").at(-1)).toBe(expected);
    if (network === "Pinterest") expect(share.searchParams.get("media")).toBe(origin + socialImagePath);
  }
  await page.goto(await sharedComparison(group));
  await expect(page.getByRole("button", { name: "Goal types & set pieces" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Options", exact: true })).toContainText("2");
});

test("Instagram opens the device share sheet and respects cancellation", async ({ page }) => {
  await page.goto("/scoring-calculator");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", { value: async ({ url }: ShareData) => {
      document.body.dataset.shareUrl = url;
      throw new DOMException("Cancelled", "AbortError");
    } });
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async () => { document.body.dataset.copied = "yes"; },
    } });
  });
  await page.getByRole("button", { name: "Share on Instagram" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-share-url", await sharedComparison(page));
  await expect(page.locator("body")).not.toHaveAttribute("data-copied");
  await expect(page.getByRole("dialog", { name: "Share on Instagram" })).toHaveCount(0);
});

test("Instagram Direct fallback offers the current link even with clipboard access blocked", async ({ page }) => {
  await page.goto("/international");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (url: string) => {
        if (document.body.dataset.copied) throw new DOMException("Blocked", "NotAllowedError");
        document.body.dataset.copied = url;
      },
    } });
  });
  const trigger = page.getByRole("button", { name: "Share on Instagram" });
  const dialog = page.getByRole("dialog", { name: "Share on Instagram" });
  const url = await sharedComparison(page);
  await trigger.click();
  await expect(dialog.getByRole("status")).toContainText("Link copied");
  await expect(page.locator("body")).toHaveAttribute("data-copied", url);
  await expect(dialog.getByRole("link", { name: "Open Instagram" })).toHaveAttribute("href", "https://www.instagram.com/direct/inbox/");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(dialog.getByRole("status")).toContainText("Copy this link");
  await expect(dialog.getByRole("textbox", { name: "Comparison link" })).toHaveValue(url);
  await dialog.getByRole("button", { name: "Close Instagram sharing" }).click();
  await expect(dialog).toBeHidden();
});
