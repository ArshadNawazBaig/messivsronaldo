import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { openStore } from "../../src/lib/admin/store";
import { saveMedia } from "../../src/lib/blog/store";
test.use({ actionTimeout: 15_000 });
const origin = "http://localhost:3002";
const coverUrl = "https://images.example.test/cover?id=7&width=1200";
const inlineUrl = "https://images.example.test/story.png";
async function mockImages(page: Page) {
  const body = await sharp({ create: { width: 240, height: 140, channels: 3, background: "#668a32" } }).png().toBuffer();
  await page.route("https://images.example.test/**", route => {
    expect(route.request().headers().referer).toBeUndefined();
    return route.fulfill({ contentType: "image/png", body });
  });
}
async function signIn(page: Page) {
  await page.goto("/admin/blog"); await page.getByLabel("Email address", {exact:true}).fill("admin@example.com");
  await page.getByLabel("Admin password").fill("integration-test-password-only");
  await page.getByRole("button", { name: "Sign in to dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Blog editor" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New article", exact: true }).first()).toBeEnabled();
  await expect(page.getByRole("combobox", { name: "Article language" })).toHaveCount(0);
}
test("blog API protects drafts, enforces limits and no longer accepts file uploads", async ({ request, page }) => {
  expect((await request.get("/api/admin/blog")).status()).toBe(401);
  expect((await request.post("/api/admin/blog", { headers: { origin }, data: {} })).status()).toBe(401);
  await signIn(page);
  expect((await page.request.post("/api/admin/blog", { headers: { origin: "https://attacker.example" }, data: {} })).status()).toBe(403);
  const retired = await page.request.post("/api/admin/blog/images", { headers: { origin, "content-type": "image/png" }, data: "unused" });
  expect([404, 405]).toContain(retired.status());
  expect((await page.request.post("/api/admin/blog", { headers: { origin, "content-type": "application/json" }, data: "x".repeat(750_001) })).status()).toBe(413);
  expect((await page.request.get("/api/admin/blog?locale=xx")).status()).toBe(400);
  expect((await page.request.get("/api/admin/blog")).headers()["cache-control"]).toBe("private, no-store");
});

test("admin writes, formats, links a cover, previews, publishes, edits and deletes an article", async ({ page, browser }, info) => {
  test.setTimeout(120_000);
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await signIn(page);
  await page.screenshot({ path: `.artifacts/blog-library-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const libraryAudit = await new AxeBuilder({ page }).include('[aria-label="Article library"]').analyze();
  expect(libraryAudit.violations.map(item => item.id)).toEqual([]);

  await expect(page.getByRole("button", { name: "New article", exact: true }).first()).toBeEnabled();
  await page.getByRole("button", { name: "New article", exact: true }).first().click();
  let slug = `editor-${info.project.name}-${Date.now()}`;
  const title = `Editorial test ${info.project.name}`;
  await page.getByLabel("Article title", { exact: true }).fill(title);
  if (page.viewportSize()!.width <= 900) {
    await expect(page.getByLabel("Search articles", { exact: true })).toBeHidden();
    await page.getByRole("button", { name: "Browse articles" }).click();
    await expect(page.getByLabel("Search articles", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Hide articles" }).click();
    await expect(page.getByLabel("Article title", { exact: true })).toHaveValue(title);
  }
  await page.getByLabel("URL slug", { exact: true }).fill(slug);
  await page.getByLabel("Excerpt / search description").fill("An isolated article for the editor test.");
  const settings = page.getByRole("region", { name: "Article settings" });
  const titleBox = (await page.getByLabel("Article title", { exact: true }).boundingBox())!;
  const sidebar = (await settings.boundingBox())!;
  if (info.project.name === "desktop") {
    expect(sidebar.x).toBeGreaterThan(titleBox.x + titleBox.width);
    expect(Math.abs(sidebar.y - titleBox.y)).toBeLessThan(60);
  } else {
    const area = (await page.getByRole("textbox", { name: "Article body", exact: true }).boundingBox())!;
    expect(sidebar.y).toBeGreaterThan(area.y + area.height);
  }
  const tagInput = settings.getByLabel("Tags", { exact: true });
  await tagInput.fill("World Cup");
  await tagInput.press("Enter");
  await tagInput.fill("world cup, Champions League, Match reports");
  await expect(settings.getByRole("listitem")).toHaveCount(3);
  await settings.getByRole("button", { name: "Remove tag Match reports" }).click();
  await tagInput.fill("Analysis");
  await settings.getByRole("button", { name: "Add tag" }).click();
  await expect(settings.getByRole("listitem")).toHaveText(["World Cup", "Champions League", "Analysis"]);
  const body = page.getByRole("textbox", { name: "Article body", exact: true });
  await body.fill("Original article body for publishing tests.");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `.artifacts/blog-writing-${info.project.name}.png` });
  await page.getByRole("region", { name: "Article editor" }).screenshot({ path: info.outputPath("article-settings.png") });
  await body.press("ControlOrMeta+a"); await page.getByRole("button", { name: "Bold", exact: true }).click();
  await page.getByRole("button", { name: "Add or edit link" }).click();
  await page.getByLabel("Link URL", { exact: true }).fill("https://example.com/evidence"); await page.getByRole("button", { name: "Apply link" }).click();
  await mockImages(page);
  await page.getByRole("button", { name: "Add cover image" }).click();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByLabel("Image URL", { exact: true }).fill(coverUrl);
  await page.getByLabel("Image description (alt text)", { exact: true }).fill("Synthetic green cover image");
  await page.getByLabel("Caption / photo credit (optional)").fill("Synthetic test image");
  await expect(page.getByRole("img", { name: "Image preview" })).toBeVisible();
  await page.getByRole("group", { name: "Cover image", exact: true }).screenshot({ path: info.outputPath("cover-link.png") });
  await page.getByRole("button", { name: "Use cover image", exact: true }).click();
  await expect(page.getByLabel("Cover image alt text")).toHaveValue("Synthetic green cover image");
  await expect(page.getByRole("img", { name: "Synthetic green cover image" })).toHaveAttribute("src", coverUrl);
  await page.getByRole("button", { name: "Replace cover image" }).click();
  await expect(page.getByLabel("Image URL", { exact: true })).toHaveValue(coverUrl);
  await page.getByLabel("Image URL", { exact: true }).fill(inlineUrl);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("img", { name: "Synthetic green cover image" })).toHaveAttribute("src", coverUrl);
  await tagInput.fill("Finals");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const expectedTags = ["World Cup", "Champions League", "Analysis", "Finals"];
  await expect(page.getByRole("list", { name: "Article tags" }).getByRole("listitem")).toHaveText(expectedTags);
  await expect(page.locator("strong").filter({ hasText: "Original article body" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Original article body for publishing tests." })).toHaveAttribute("href", "https://example.com/evidence");
  await page.getByRole("button", { name: "Continue editing" }).click();
  await expect(body).toContainText("Original article body");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByLabel("URL slug", { exact: true })).toBeEnabled();
  slug = `${slug}-renamed`;
  await page.getByLabel("URL slug", { exact: true }).fill(slug);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByLabel("URL slug", { exact: true })).toHaveValue(slug);
  await expect(settings.getByRole("listitem")).toHaveText(expectedTags);
  await expect(page.getByText("Unsaved changes", { exact: true })).toHaveCount(0);
  const visitor = await browser.newContext({ baseURL: origin }); const publicPage = await visitor.newPage();
  expect((await visitor.request.get(`/insights/${slug}`)).status()).toBe(404);
  await mockImages(publicPage);
  const before = (await (await page.request.get("/api/admin/blog")).json()).posts.find((post: { slug: string }) => post.slug === slug);
  await page.getByRole("button", { name: "Publish article", exact: true }).click();
  await expect(page.getByRole("link", { name: "View live" })).toBeVisible();
  await publicPage.goto(`/insights/${slug}`);
  await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(publicPage.locator("article strong").filter({ hasText: "Original article body" })).toBeVisible();
  await expect(publicPage.locator("article time")).toHaveCount(0);
  await expect(publicPage.locator('meta[property="article:published_time"]')).toHaveAttribute("content", /\d{4}-\d\d-\d\d/);
  await expect(publicPage.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  const publicImage = publicPage.getByRole("img", { name: "Synthetic green cover image" });
  await expect(publicImage).toHaveAttribute("src", coverUrl);
  await publicImage.scrollIntoViewIfNeeded();
  await expect(publicImage).toHaveJSProperty("naturalWidth", 240);
  await expect(publicPage.locator("article figcaption")).toHaveText("Synthetic test image");
  await expect(publicPage.locator('meta[property="og:image"]').first()).toHaveAttribute("content", coverUrl);
  await expect(publicPage.getByRole("list", { name: "Article tags" }).getByRole("listitem")).toHaveText(expectedTags);
  expect(await publicPage.locator('meta[property="article:tag"]').evaluateAll(items => items.map(item => item.getAttribute("content")))).toEqual(expectedTags);
  await expect(publicPage.locator('meta[name="keywords"]')).toHaveAttribute("content", expectedTags.join(","));
  expect(await (await visitor.request.get("/sitemap.xml")).text()).toContain(`/insights/${slug}`);
  await publicPage.goto("/insights"); await expect(publicPage.locator(`.editorial-card[href="/insights/${slug}"]`)).toBeVisible();
  await publicPage.getByRole("button", { name: /Search the site/ }).click();
  await publicPage.getByRole("textbox", { name: "Search pages" }).fill(title);
  await expect(publicPage.locator(`dialog a[href="/insights/${slug}"]`)).toBeVisible();
  await page.getByLabel("Article title", { exact: true }).fill(`${title} revised`);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Unsaved changes", { exact: true })).toHaveCount(0);
  await publicPage.goto(`/insights/${slug}`); await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(title);
  const stale = await page.request.post("/api/admin/blog", { headers: { origin }, data: { id: before.id, slug, revision: before.revision, action: "publish", draft: before.draft } });
  expect(stale.status()).toBe(409);
  await page.getByRole("button", { name: "Publish changes", exact: true }).click();
  await expect(page.getByRole("region", { name: "Article editor" }).getByText("Published", { exact: true })).toBeVisible();
  await publicPage.reload(); await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(`${title} revised`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const audit = await new AxeBuilder({ page }).include('[aria-label="Article editor"]').analyze(); expect(audit.violations.map(item => item.id)).toEqual([]);
  await page.screenshot({ path: `.artifacts/blog-editor-${info.project.name}.png`, fullPage: true });
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page.getByText(`Permanently deleted “${title} revised”.`)).toBeVisible();
  await expect(page.getByRole("region", { name: "Article editor" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Restore as draft" })).toHaveCount(0);
  expect((await visitor.request.get(`/insights/${slug}`)).status()).toBe(404);
  expect(await (await visitor.request.get("/sitemap.xml")).text()).not.toContain(`/insights/${slug}`);
  await visitor.close(); expect(errors).toEqual([]);
});

test("the article list confirms permanent deletion and releases the article URL", async ({ page, request }, info) => {
  await signIn(page);
  const id = randomUUID();
  const slug = `delete-${id}`;
  const title = `Article list deletion ${info.project.name}`;
  const draft = {
    title, description: "A temporary article.", category: "Test",
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Temporary content" }] }] },
  };
  const published = await page.request.post("/api/admin/blog", { headers: { origin }, data: { id, slug, action: "publish", revision: 0, draft } });
  expect(published.ok()).toBe(true);
  await page.reload();
  await page.getByRole("textbox", { name: "Search articles" }).fill(slug);
  const row = page.getByRole("row").filter({ hasText: slug });
  const remove = row.getByRole("button", { name: `Delete ${title}`, exact: true });
  await expect(remove).toBeVisible();
  const records = page.getByRole("region", { name: "Article records" });
  expect(await records.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  let prompt = "";
  page.once("dialog", dialog => { prompt = dialog.message(); return dialog.dismiss(); });
  await remove.click();
  expect(prompt).toContain(title);
  expect(prompt).toContain("cannot be undone");
  await expect(row).toContainText("Published");
  expect((await request.get(`/insights/${slug}`)).status()).toBe(200);

  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Articles pagination" })).toContainText("0 results");
  expect((await request.get(`/insights/${slug}`)).status()).toBe(404);
  await page.reload();
  await expect(page.getByRole("button", { name: "New article", exact: true })).toBeEnabled();
  await page.getByRole("textbox", { name: "Search articles" }).fill(slug);
  await expect(row).toHaveCount(0);
  const library = await (await page.request.get("/api/admin/blog")).json();
  expect(library.posts.some((post: { slug: string }) => post.slug === slug)).toBe(false);
  const restore = await page.request.post("/api/admin/blog", { headers: { origin }, data: { action: "restore", id, slug, revision: 1 } });
  expect(restore.status()).toBe(409);
  const replacement = await page.request.post("/api/admin/blog", { headers: { origin }, data: {
    action: "save", id: randomUUID(), slug, revision: 0, draft: { ...draft, title: "Replacement draft" },
  } });
  expect(replacement.ok()).toBe(true);
  expect((await request.get(`/insights/${slug}`)).status()).toBe(404);
});

test("list deletion protects unsaved changes and closes the selected draft after deletion", async ({ page }, info) => {
  await signIn(page);
  const title = `Draft to delete ${info.project.name}`;
  const input = page.getByLabel("Article title", { exact: true });
  await page.getByRole("button", { name: "New article", exact: true }).click();
  await input.fill(title);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByLabel("URL slug", { exact: true })).toBeEnabled();
  await input.fill(`${title} revised`);
  await page.getByRole("button", { name: "Browse articles" }).click();
  await expect(page.getByRole("button", { name: `Delete ${title}`, exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Save draft" }).click();
  const remove = page.getByRole("button", { name: `Delete ${title} revised`, exact: true });
  await page.route("**/api/admin/blog", route => route.fulfill({ status: 503, json: { error: "Please try again." } }), { times: 1 });
  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(page.getByRole("complementary", { name: "Article library" }).getByRole("alert")).toContainText("Please try again.");
  await expect(remove).toBeEnabled();
  await expect(input).toHaveValue(`${title} revised`);
  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Article editor" })).toHaveCount(0);
});

test("a broken image shows the fallback and editing the original URL restores the preview", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "New article", exact: true }).first().click();
  await page.getByRole("button", { name: "Insert image", exact: true }).click();
  const failed = "https://images.example.test/unavailable";
  await page.route(failed, route => route.abort());
  const url = page.getByLabel("Image URL", { exact: true });
  await url.fill(failed);
  await expect(page.getByRole("alert").filter({ hasText: "Image preview unavailable" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Image preview" })).toHaveAttribute("data-image-fallback", "pitch");
  await page.getByLabel("Image description (alt text)", { exact: true }).fill("Stadium at kick-off");
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  const image = page.locator(".tiptap img");
  await expect(image).toHaveAttribute("data-image-fallback", "pitch");
  await image.click();
  await page.getByRole("button", { name: /Edit image link/ }).click();
  await expect(url).toHaveValue(failed);
  const original = "https://res.cloudinary.com/example/image/upload/v1/the-rivalry/stadium.webp";
  const bytes = await sharp({ create: { width: 80, height: 40, channels: 3, background: "#15e0dc" } }).webp().toBuffer();
  await page.route("https://res.cloudinary.com/**", route => route.fulfill({ contentType: "image/webp", body: bytes }));
  await url.fill(original);
  await page.getByRole("button", { name: "Update image" }).click();
  await expect(image).toHaveAttribute("loading", "lazy");
  await expect(image).toHaveAttribute("srcset", /c_limit,w_\d+,q_auto,f_auto/);
  await expect(image).toHaveAttribute("alt", "Stadium at kick-off");
  await image.evaluate((el: HTMLImageElement) => el.decode());
  await expect(image).not.toHaveAttribute("data-image-fallback", "pitch");
});

test("long articles scroll inside the fixed-height body without moving the formatting toolbar", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "New article", exact: true }).click();
  const body = page.getByRole("textbox", { name: "Article body" });
  const toolbar = page.getByRole("group", { name: "Text formatting" });
  const height = await body.evaluate(element => element.clientHeight);
  await body.fill("A paragraph in a long match report. ".repeat(150));
  await expect(body).toHaveJSProperty("clientHeight", height);

  await toolbar.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await body.evaluate(element => { element.scrollTop = 0; });
  await expect(toolbar).toBeInViewport({ ratio: 1 });
  const top = (await toolbar.boundingBox())!.y;
  const scroll = await body.evaluate(element => {
    element.scrollTop = element.scrollHeight;
    return element.scrollTop;
  });
  expect(scroll).toBeGreaterThan(0);
  expect((await toolbar.boundingBox())!.y).toBeCloseTo(top);
  await expect(toolbar).toBeInViewport({ ratio: 1 });
});

test("inline images, tables, drafts and unsaved changes survive preview", async ({ page, request }, info) => {
  test.setTimeout(90_000);
  await signIn(page);
  await expect(page.getByRole("button", { name: "New article", exact: true }).first()).toBeEnabled();
  await page.getByRole("button", { name: "New article", exact: true }).first().click();
  await page.getByLabel("Article title", { exact: true }).fill("Football draft");
  const slug = `draft-${Date.now()}`;
  await page.getByLabel("URL slug", { exact: true }).fill(slug);
  await page.getByLabel("Excerpt / search description").fill("Inline image publishing test.");
  await page.getByRole("textbox", { name: "Article body", exact: true }).fill("An isolated draft for the article editor.");
  await page.getByRole("button", { name: "Insert table", exact: true }).click();
  await expect(page.locator(".tiptap table")).toHaveCount(1);
  await page.getByRole("button", { name: "Add row", exact: true }).click(); await expect(page.locator(".tiptap table tr")).toHaveCount(4);
  await page.getByRole("button", { name: "Remove table", exact: true }).click();
  await page.getByRole("textbox", { name: "Article body", exact: true }).press("ControlOrMeta+End");
  await page.getByRole("button", { name: "Insert image", exact: true }).click();
  await mockImages(page);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  const url = page.getByLabel("Image URL", { exact: true });
  await url.fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "HTTPS image URL" })).toBeVisible();
  await url.fill(coverUrl);
  await page.getByLabel("Image description (alt text)", { exact: true }).fill("A synthetic inline image");
  await page.getByLabel("Caption / photo credit (optional)").fill("Inline credit");
  await expect(page.getByRole("img", { name: "Image preview" })).toBeVisible();
  await page.getByRole("group", { name: "Add an image", exact: true }).screenshot({ path: info.outputPath("inline-link.png") });
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  await expect(page.locator(".tiptap img")).toHaveAttribute("src", coverUrl);
  await page.locator(".tiptap img").click();
  await page.getByRole("button", { name: /Edit image link/ }).click();
  await expect(url).toHaveValue(coverUrl);
  await url.fill(inlineUrl);
  await page.getByRole("button", { name: "Update image" }).click();
  await expect(page.locator(".tiptap img")).toHaveAttribute("src", inlineUrl);
  if (await page.getByRole("button",{name:"Open admin navigation"}).isVisible()) await page.getByRole("button",{name:"Open admin navigation"}).click();
  page.once("dialog", dialog => dialog.dismiss()); await page.getByRole("link", { name: "Overview", exact: true }).filter({visible:true}).click();
  if (await page.getByRole("button",{name:"Close admin navigation"}).isVisible()) await page.getByRole("button",{name:"Close admin navigation"}).click();
  await expect(page).toHaveURL(/\/admin\/blog$/);
  await page.getByRole("button", { name: "Preview", exact: true }).click(); await expect(page.getByRole("img", { name: "A synthetic inline image" })).toBeVisible();
  await page.getByRole("button", { name: "Continue editing" }).click(); await expect(page.locator(".tiptap img")).toHaveCount(1);
  await page.getByRole("button", { name: "Save draft", exact: true }).click(); await expect(page.getByText("Unsaved changes", { exact: true })).toHaveCount(0);
  await page.reload(); await page.getByRole("button", { name: /Football draft/ }).first().click();
  await expect(page.locator(".tiptap img")).toHaveAttribute("src", inlineUrl);
  await expect(page.locator(".tiptap img")).toHaveAttribute("title", "Inline credit");
  await expect(page.locator(".tiptap img")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Publish article", exact: true }).click();
  await expect(page.getByRole("link", { name: "View live" })).toBeVisible();
  const article = await request.get(`/insights/${slug}`);
  expect(article.ok()).toBe(true);
  expect(await article.text()).toContain(`src="${inlineUrl}"`);
  expect(await article.text()).toContain("<figcaption>Inline credit</figcaption>");
});

test("previously uploaded media stays private until publication and after removal", async ({ page, request }) => {
  await signIn(page);
  const db = openStore(".artifacts/admin-integration.sqlite");
  const bytes = await sharp({ create: { width: 32, height: 32, channels: 3, background: "#668a32" } }).webp().toBuffer();
  const path = await saveMedia(bytes, db).finally(() => db.close());
  const id = randomUUID();
  const draft = {
    title: "Legacy media", description: "Legacy media test", category: "Test", image: { path, alt: "Legacy cover" },
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Testing old media" }] }] },
  };
  for (const [revision, action] of ["save", "publish", "delete"].entries()) {
    const response = await page.request.post("/api/admin/blog", {
      headers: { origin }, data: { id, slug: `legacy-${id}`, action, revision, draft },
    });
    expect(response.ok()).toBe(true);
    const publicImage = await request.get(path);
    expect(publicImage.status()).toBe(action === "publish" ? 200 : 404);
    if (action === "publish") {
      expect(publicImage.headers()["cache-control"]).toBe("private, no-store");
      expect(await publicImage.body()).toEqual(bytes);
    }
    expect(await (await page.request.get(path)).body()).toEqual(bytes);
  }
});

test("media endpoints require admin access and protect draft and published images", async ({ request, page }) => {
  const endpoint = "/api/admin/media";
  expect((await request.get(endpoint)).status()).toBe(401);
  expect((await request.post(endpoint, { headers: { origin } })).status()).toBe(401);
  expect((await request.delete(endpoint, { headers: { origin } })).status()).toBe(401);
  await signIn(page);
  const client = page.request;
  for (const method of ["POST", "DELETE"]) {
    expect((await client.fetch(endpoint, { method, headers: { origin: "https://example.test" } })).status()).toBe(403);
  }
  expect((await client.post(endpoint, { headers: { origin, "content-type": "image/svg+xml" }, data: "<svg/>" })).status()).toBe(415);
  expect((await client.delete(endpoint + "?id=another-folder/photo", { headers: { origin } })).status()).toBe(400);
  const offline = await client.get(endpoint);
  expect(offline.status()).toBe(503);
  expect(offline.headers()["cache-control"]).toBe("private, no-store");
  const id = randomUUID();
  const cover = `the-rivalry/cover-${randomUUID()}`;
  const inline = `the-rivalry/inline-${randomUUID()}`;
  const url = (asset: string) => `https://res.cloudinary.com/example/image/upload/v1/${asset}.webp`;
  const post = { id, slug: `usage-${id}`, locale: "en" };
  const draft = {
    title: "Image protection", category: "Tests", description: "Test article",
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Example" }] }] },
  };
  const publish = await client.post("/api/admin/blog", { headers: { origin }, data: {
    ...post, revision: 0, action: "publish", draft: { ...draft, image: { path: url(cover), alt: "Cover" } },
  } });
  expect(publish.ok()).toBe(true);
  const save = await client.post("/api/admin/blog", { headers: { origin }, data: {
    ...post, revision: 1, action: "save", draft: { ...draft, body: { type: "doc", content: [
      { type: "blockquote", content: [{ type: "image", attrs: { src: url(inline), alt: "Inline" } }] },
    ] } },
  } });
  expect(save.ok()).toBe(true);
  try {
    for (const asset of [inline, cover]) {
      const result = await client.delete(endpoint, { headers: { origin }, params: { id: asset } });
      expect(result.status()).toBe(409);
      expect((await result.json()).error).toContain("Image protection");
    }
  } finally {
    const cleanup = await client.post("/api/admin/blog", { headers: { origin }, data: { ...post, revision: 2, action: "delete" } });
    expect(cleanup.ok()).toBe(true);
  }
});

test("media library uploads, searches and reuses the same image for a cover and the article body", async ({ page }, info) => {
  test.setTimeout(60_000);
  await signIn(page);
  await mockImages(page);
  const item = { id: `the-rivalry/stadium-${randomUUID()}`, name: "stadium", url: coverUrl, thumbnail: inlineUrl,
    created: "2026-01-01T00:00:00Z", width: 240, height: 140, bytes: 6200 };
  let uploaded = false;
  await page.route("**/api/admin/media**", async route => {
    const request = route.request();
    if (request.method() === "POST") {
      expect(request.headers()["content-type"]).toBe("image/png");
      expect(new URL(request.url()).searchParams.get("name")).toBe("stadium.png");
      uploaded = true;
      return route.fulfill({ status: 201, json: { image: item } });
    }
    if (request.method() === "DELETE") {
      expect(new URL(request.url()).searchParams.get("id")).toBe(item.id);
      uploaded = false;
      return route.fulfill({ json: { deleted: true } });
    }
    return route.fulfill({ json: { images: uploaded ? [item] : [] } });
  });
  const nav = page.getByRole("button", { name: "Open admin navigation" });
  if (await nav.isVisible()) await nav.click();
  await page.getByRole("link", { name: "Media library", exact: true }).click();
  await expect(page.getByText("Your media library is empty")).toBeVisible();
  const file = { name: "stadium.png", mimeType: "image/png", buffer: await sharp({ create: { width: 240, height: 140, channels: 3, background: "#668a32" } }).png().toBuffer() };
  const upload = () => page.getByLabel("Image files").setInputFiles(file);
  await upload();
  await expect(page.getByText("Uploaded 1 image to Cloudinary.")).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search images" });
  await search.fill("missing");
  await expect(page.getByText("No matching images")).toBeVisible();
  await search.fill("stad");
  await expect(page.getByRole("link", { name: "Open stadium in a new tab" })).toHaveAttribute("href", coverUrl);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("media.png") });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete stadium" }).click();
  await expect(page.getByText(/Deleted .* from Cloudinary/)).toBeVisible();
  await upload();
  await expect(page.getByText("Uploaded 1 image to Cloudinary.")).toBeVisible();
  await page.goto("/admin/blog");
  await page.getByRole("button", { name: "New article", exact: true }).first().click();
  for (const cover of [true, false]) {
    await page.getByRole("button", { name: cover ? "Add cover image" : "Insert image", exact: true }).click();
    await page.getByRole("button", { name: "Media library", exact: true }).click();
    const picker = page.getByRole("dialog", { name: "Choose an image" });
    const pick = picker.getByRole("button", { name: "Use stadium" });
    await expect(pick).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    expect(await picker.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    if (cover) await page.screenshot({ path: info.outputPath("picker.png") });
    await pick.click();
    await expect(picker).toHaveCount(0);
    await expect(page.getByLabel("Image URL", { exact: true })).toHaveValue(coverUrl);
    await page.getByLabel("Image description (alt text)", { exact: true }).fill(cover ? "Cover view" : "Inline view");
    await page.getByRole("button", { name: cover ? "Use cover image" : "Add image", exact: true }).click();
    await expect(page.getByRole("img", { name: cover ? "Cover view" : "Inline view" })).toHaveAttribute("src", coverUrl);
  }
});
