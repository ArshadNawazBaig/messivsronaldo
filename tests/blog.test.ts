import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { openStore } from "../src/lib/admin/store";
import { articles } from "../src/lib/articles";
import { cleanDocument, draftSchema, emptyDocument, seedDraft, type BlogDraft, type RichNode } from "../src/lib/blog/model";
import { mediaIsPublic, mergePublished, readAdminPosts, readMedia, readPosts, saveMedia, seedPost, writePost } from "../src/lib/blog/store";
import { readPublicPosts } from "../src/lib/blog/public-store";
import { getPublicPages } from "../src/lib/public-pages";
import { relatedContent } from "../src/lib/content-discovery";
import { checkPublicBlogReads } from "./helpers/blog-public";

test("public blog queries omit drafts, preserve overrides, and check cover and nested image visibility", async () => {
  const db = openStore(":memory:");
  try { await checkPublicBlogReads(db); } finally { db.close(); }
});

const body = (text: string): RichNode => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const draft = (title = "A synthetic article"): BlogDraft => ({ title, description: "An isolated test article, not real football news.", category: "Testing", summary: "", image: null, citations: [], body: body("Original published text") });

test("blog lifecycle isolates drafts, rejects stale edits and completely removes deleted articles", async () => {
  const db = openStore(":memory:");
  try {
    const command = { id: randomUUID(), locale: "en", slug: "test-story", revision: 0, draft: draft(), action: "save" as const };
    let post = await writePost(command, db);
    assert.equal(post.revision, 1);
    assert.equal(mergePublished(await readPosts(db)).some(article => article.slug === post.slug), false);
    await assert.rejects(writePost({ ...command, action: "publish" }, db), /another session/);
    post = await writePost({ ...command, action: "publish", revision: post.revision }, db);
    assert.equal(post.published?.title, command.draft.title);
    assert.equal(mergePublished(await readPosts(db))[0].slug, post.slug);
    const firstPublished = post.published?.published;
    post = await writePost({ ...command, revision: post.revision, draft: draft("Draft edit") }, db);
    assert.equal(post.draft.title, "Draft edit"); assert.equal(post.published?.title, command.draft.title); assert.equal(post.draftChanged, true);
    post = await writePost({ ...command, revision: post.revision, action: "publish", draft: post.draft }, db);
    assert.equal(post.published?.title, "Draft edit"); assert.equal(post.published?.published, firstPublished);
    const published = mergePublished(await readPosts(db));
    assert.ok(getPublicPages([], "2026-09-28", published).some(page => page.path === `/insights/${post.slug}`));
    assert.ok(relatedContent(`/insights/${post.slug}`, 4, published).length);
    post = await writePost({ ...command, revision: post.revision, action: "unpublish" }, db);
    assert.equal(post.published, null); assert.equal(post.deleted, false);
    await assert.rejects(writePost({ ...post, action: "delete", revision: post.revision - 1 }, db), /another session/);
    assert.equal((await readPosts(db))[0].draft.title, "Draft edit");
    assert.equal(await writePost({ ...post, action: "delete" }, db), null);
    assert.deepEqual(await readPosts(db), []);
    assert.equal(db.prepare("SELECT 1 FROM blog_posts").get(), undefined);
    await assert.rejects(writePost({ ...post, action: "restore" }, db), /another session/);
    await assert.rejects(writePost({ ...post, action: "publish" }, db), /another session/);
    const replacement = await writePost({ ...command, id: randomUUID() }, db);
    assert.equal(replacement.slug, command.slug);
    assert.equal(replacement.draft.title, command.draft.title);
  } finally { db.close(); }
});

test("existing articles retain live content until publication and never reappear after deletion", async () => {
  const db = openStore(":memory:");
  try {
    const original = articles.find(article => article.preset)!;
    const seed = seedPost(original);
    const command = { action: "save" as const, id: seed.id, slug: seed.slug, locale: seed.locale, revision: 0, draft: { ...seed.draft, title: "Edited guide" } };
    await assert.rejects(writePost({ ...command, id: randomUUID() }, db), /existing article/);
    let post = await writePost(command, db);
    assert.equal(mergePublished(await readPosts(db)).find(article => article.slug === seed.slug)?.title, original.title);
    post = await writePost({ ...command, action: "publish", revision: post.revision }, db);
    assert.equal(post.published?.title, "Edited guide"); assert.deepEqual(post.published?.preset, original.preset);
    await writePost({ ...command, action: "delete", revision: post.revision }, db);
    assert.equal(db.prepare("SELECT 1 FROM blog_posts WHERE slug=?").get(seed.slug), undefined);
    assert.equal((await readAdminPosts(db)).some(entry => entry.slug === seed.slug), false);
    const entries = mergePublished(await readPublicPosts(db));
    assert.equal(entries.some(article => article.slug === seed.slug), false);
    assert.equal(relatedContent("/scoring-calculator", 50, entries).some(item => item.path === `/insights/${seed.slug}`), false);
    assert.equal(getPublicPages([], "2026-09-28", entries).some(item => item.path === `/insights/${seed.slug}`), false);
    await assert.rejects(writePost(command, db), /changed/);
    await assert.rejects(writePost({ ...command, action: "restore" }, db), /not in Trash/);
    const replacement = await writePost({ ...command, id: randomUUID(), draft: draft("New article"), action: "publish" }, db);
    assert.equal(replacement.published?.preset, undefined);
    assert.equal(mergePublished(await readPublicPosts(db)).find(entry => entry.slug === seed.slug)?.title, "New article");
    await writePost({ ...replacement, action: "delete" }, db);
    assert.equal(mergePublished(await readPublicPosts(db)).some(entry => entry.slug === seed.slug), false);
    for (const article of articles) assert.doesNotThrow(() => draftSchema.parse(seedDraft(article)));
  } finally { db.close(); }
});

test("items left in Trash by older versions can be permanently deleted or restored", async () => {
  const db = openStore(":memory:");
  try {
    const archived = { ...seedPost(articles[0]), revision: 1, deleted: true, published: null };
    const insert = db.prepare("INSERT INTO blog_posts(id,locale,slug,revision,data) VALUES (?,?,?,?,?)");
    insert.run(archived.id, "en", archived.slug, archived.revision, JSON.stringify(archived));
    const other = { ...archived, id: randomUUID(), slug: "old-draft" };
    insert.run(other.id, "en", other.slug, other.revision, JSON.stringify(other));
    await writePost({ ...archived, action: "delete" }, db);
    assert.equal((await readAdminPosts(db)).some(entry => entry.slug === archived.slug), false);
    assert.deepEqual(await readPosts(db), [other]);
    const restored = await writePost({ ...other, action: "restore" }, db);
    assert.equal(restored.deleted, false);
    assert.equal(restored.published, null);
  } finally { db.close(); }
});

test("article identity and unique URLs are protected against competing writers", async () => {
  const db = openStore(":memory:");
  try {
    const command = { id: randomUUID(), locale: "en", slug: "unique-test", revision: 0, action: "save", draft: draft() };
    const first = await Promise.allSettled([writePost(command, db), writePost({ ...command, id: randomUUID() }, db)]);
    assert.equal(first.filter(result => result.status === "fulfilled").length, 1);
    const [post] = await readPosts(db);
    const renamed = await writePost({ ...command, id: post.id, revision: 1, slug: "changed-url", draft: draft("Renamed article") }, db);
    assert.ok(renamed);
    assert.equal(renamed.slug, "changed-url");
    assert.equal((await readPosts(db))[0].slug, "changed-url");
    await assert.rejects(writePost({ ...command, id: post.id, revision: 1, slug: "stale-url", draft: draft() }, db), /another session/);
    const edits = await Promise.allSettled([1, 2].map(number => writePost({ ...command, id: post.id, revision: renamed.revision, slug: renamed.slug, draft: draft(`Concurrent ${number}`) }, db)));
    assert.equal(edits.filter(result => result.status === "fulfilled").length, 1);
    assert.equal((await readPosts(db))[0].revision, 3);
    await assert.rejects(writePost({ ...command, id: randomUUID(), locale: "ar" }, db));
    assert.equal((await readPosts(db)).length, 1);
  } finally { db.close(); }
});

test("rich text rejects executable content, malformed documents and missing publication fields", async () => {
  const db = openStore(":memory:");
  try {
    for (const href of ["javascript:alert(1)", "data:text/html,hello", "//attacker.example", "/\\attacker.example", "https://x\n.example"]) assert.throws(() => cleanDocument({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Link", marks: [{ type: "link", attrs: { href } }] }] }] }));
    assert.throws(() => cleanDocument({ type: "doc", content: [{ type: "script", text: "alert(1)" }] }));
    assert.throws(() => cleanDocument({ type: "doc", content: [{ type: "image", attrs: { src: "data:image/svg+xml,<svg/>" } }] }));
    assert.throws(() => cleanDocument({ type: "doc", content: [{ type: "text", text: "Invalid child" }] }));
    const cleaned = cleanDocument({ type: "doc", attrs: { onclick: "alert(1)" }, content: [{ type: "paragraph", attrs: { style: "bad" }, content: [{ type: "text", text: "<script>plain text</script>" }] }] });
    assert.equal(JSON.stringify(cleaned).includes("onclick"), false);
    const command = { id: randomUUID(), locale: "en", slug: "invalid", revision: 0, action: "publish", draft: { ...draft(), body: emptyDocument } };
    await assert.rejects(writePost(command, db), /article text/);
    await assert.rejects(writePost({ ...command, draft: { ...draft(), title: "" } }, db), /title/);
    assert.equal((await readPosts(db)).length, 0);
  } finally { db.close(); }
});

test("article tags are optional, deduplicated and preserved through publishing", () => {
  const article = articles[0];
  const seeded = seedDraft({ ...article, tags: ["World Cup"] });
  assert.deepEqual(seeded.tags, ["World Cup"]);
  assert.ok(draftSchema.safeParse(draft()).success);
  const withTags = draftSchema.parse({ ...seeded, tags: ["  World   Cup ", "world cup", "Messi, Ronaldo", "", "#Messi"] });
  assert.deepEqual(withTags.tags, ["World Cup", "Messi", "Ronaldo"]);
  assert.equal(draftSchema.safeParse({ ...seeded, tags: ["x".repeat(65)] }).success, false);
  assert.equal(draftSchema.safeParse({ ...seeded, tags: Array.from({ length: 31 }, (_, i) => String(i)) }).success, false);
});

test("cover and inline images accept direct HTTPS links and keep local paths restricted", () => {
  const withImages = (path: string) => ({
    ...draft(), image: { path, alt: "Cover" },
    body: { type: "doc", content: [{ type: "image", attrs: { src: path, alt: "Inline", title: "Photo credit" } }] },
  });
  for (const path of ["https://img.example.com/photo.jpg", "https://cdn.example.com/asset?id=123&size=1024", "/images/brand/rivalry-duo.png", "/media/blog/00000000-0000-0000-0000-000000000000.webp"]) {
    const result = draftSchema.parse(withImages(path));
    assert.equal(result.image?.path, path);
    assert.deepEqual(result.body.content?.[0].attrs, { src: path, alt: "Inline", title: "Photo credit" });
  }
  for (const path of ["https://", "https:///image", "http://img.example.com/a", "//img.example.com/photo", "data:image/png;base64,AAA", "javascript:alert(1)", "blob:https://img.example.com/a", "https://user:pass@img.example.com/photo", "https://bad host/img", "https://img.example.com\\x", "https://img.example.com/\nfile", "/images/../private.png", "/admin/image", "https://img.example.com/" + "x".repeat(4096)]) {
    const { image, body } = withImages(path);
    assert.equal(draftSchema.safeParse({ ...draft(), image }).success, false);
    assert.throws(() => cleanDocument(body), /HTTPS image URL/);
  }
});

test("media persists independently and is public only when referenced by a published article", async () => {
  const db = openStore(":memory:");
  try {
    const data = Buffer.from("test-image-bytes"); const path = await saveMedia(data, db); const id = path.split("/").at(-1)!;
    assert.deepEqual(await readMedia(id, db), data);
    const command = { id: randomUUID(), locale: "en", slug: "with-image", revision: 0, action: "save" as const, draft: { ...draft(), image: { path, alt: "Image description" } } };
    let post = await writePost(command, db);
    assert.equal(mediaIsPublic(id, await readPosts(db)), false);
    await assert.rejects(writePost({ ...command, action: "publish", revision: 1, draft: { ...command.draft, image: { path, alt: "" } } }, db), /alt text/);
    post = await writePost({ ...command, action: "publish", revision: post.revision }, db);
    assert.equal(mediaIsPublic(id, await readPosts(db)), true);
    await writePost({ ...command, action: "delete", revision: post.revision }, db);
    assert.equal(mediaIsPublic(id, await readPosts(db)), false);
    assert.deepEqual(await readMedia(id, db), data);
  } finally { db.close(); }
});
