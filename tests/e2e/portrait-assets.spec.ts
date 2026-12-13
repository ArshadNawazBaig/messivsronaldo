import { expect, test } from "@playwright/test";

test("the hero and profiles select prebuilt artwork without a runtime resize", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", request => {
    if (request.resourceType() === "image") requested.push(new URL(request.url()).pathname);
  });
  for (const [path, artwork] of [["/", "duo"], ["/players/messi", "messi"], ["/players/ronaldo", "ronaldo"]]) {
    requested.length = 0;
    await page.goto(path);
    const images = page.locator("#page-introduction picture img");
    await expect(images).toHaveCount(artwork === "duo" ? 2 : 1);
    const urls = await images.evaluateAll(async images => Promise.all(images.map(async element => {
      const image = element as HTMLImageElement;
      await image.decode();
      return new URL(image.currentSrc).pathname;
    })));
    expect(new Set(urls).size).toBe(1);
    expect(urls[0]).toMatch(new RegExp(`^/images/portraits/${artwork}-[0-9]+\\.webp$`));
    expect(requested).not.toContain("/_next/image");
    expect(requested).not.toContain("/images/brand/rivalry-duo.png");
    expect(requested).not.toContain(`/images/illustrations/${artwork}.png`);
  }
});

test("the server only serves known image sizes with public asset caching", async ({ request }) => {
  const response = await request.get("/images/portraits/duo-640.webp");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/webp");
  expect(response.headers()["cache-control"]).toContain("s-maxage=86400");
  expect((await request.get("/images/portraits/duo-641.webp")).status()).toBe(404);
});
