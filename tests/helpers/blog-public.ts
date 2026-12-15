import { postgresStore } from "../../src/lib/admin/database";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { articles } from "../../src/lib/articles";
import { readArticleIndex, readMediaVisibility, readPublicPosts } from "../../src/lib/blog/public-store";
import { mediaChunkBytes, mergeArticleIndex, mergePublished, readAdminPosts, readMediaChunk, readMediaSize, readPosts, saveMedia, seedPost, writePost } from "../../src/lib/blog/store";

// Exercise identical privacy and publication behavior through both SQL engines.
export async function checkPublicBlogReads(db?: Database.Database) {
  const cover = await saveMedia(Buffer.from("cover bytes"), db);
  const inlineBytes = randomBytes(mediaChunkBytes * 2 + 17);
  const inline = await saveMedia(inlineBytes, db);
  const coverId = cover.split("/").at(-1)!;
  const inlineId = inline.split("/").at(-1)!;
  const command = { id: randomUUID(), locale: "en" as const, slug: `public-${randomUUID()}`, revision: 0, action: "save" as const, draft: {
    title: "Published title", description: "A synthetic public article.", category: "Test", summary: "", citations: [], image: { path: cover, alt: "Cover" },
    body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Published body" }] },
      { type: "blockquote", content: [{ type: "image", attrs: { src: inline, alt: "Nested inline" } }] }] },
  } };
  let post = await writePost(command, db);
  assert.equal((await readPosts(db)).some(entry => entry.id === post.id), true);
  assert.equal(await readMediaVisibility(coverId, db), false);
  assert.equal(await readMediaVisibility(inlineId, db), false);
  post = await writePost({ ...command, action: "publish", revision: post.revision }, db);
  assert.equal(await readMediaVisibility(coverId, db), true);
  assert.equal(await readMediaVisibility(inlineId, db), true);
  assert.equal(await readMediaVisibility(`${randomUUID()}.webp`, db), false);
  const unpublishedImage = await saveMedia(Buffer.from("private replacement"), db);
  post = await writePost({ ...command, revision: post.revision, draft: { ...command.draft, title: "PRIVATE DRAFT TITLE", image: { path: unpublishedImage, alt: "Private" } } }, db);
  assert.equal(await readMediaVisibility(unpublishedImage.split("/").at(-1)!, db), false);
  // Older installations can hold published translations, including media unique to them.
  const legacy = { ...post, id: randomUUID(), locale: "fr", slug: `legacy-${randomUUID()}`, published: { ...post.published!, image: { path: unpublishedImage, alt: "Old cover" } } };
  if (db) {
    db.prepare("INSERT INTO blog_posts(id,locale,slug,revision,data) VALUES (?,?,?,?,?)").run(legacy.id, legacy.locale, legacy.slug, legacy.revision, JSON.stringify(legacy));
  } else {
    const pg = (await postgresStore())!;
    await pg`INSERT INTO blog_posts(id,locale,slug,revision,data) VALUES (${legacy.id},${legacy.locale},${legacy.slug},${legacy.revision},${JSON.stringify(legacy)})`;
  }
  assert.ok(!(await readPosts(db)).some(row => row.id === legacy.id));
  assert.ok(!(await readArticleIndex(db)).some(row => row.slug === legacy.slug));
  assert.ok(!(await readPublicPosts(db)).some(row => row.slug === legacy.slug));
  assert.equal(await readMediaVisibility(unpublishedImage.split("/").at(-1)!, db), false);
  const publicPosts = await readPublicPosts(db);
  assert.equal(publicPosts.some(entry => entry.locale !== "en"), false);
  const projection = publicPosts.find(entry => entry.slug === post.slug)!;
  assert.equal(projection.published?.title, "Published title");
  assert.equal("draft" in projection, false);
  assert.equal(JSON.stringify(publicPosts).includes("PRIVATE DRAFT TITLE"), false);
  const index = await readArticleIndex(db);
  const summary = index.find(entry => entry.slug === post.slug)!;
  assert.equal(summary.published?.title, "Published title");
  assert.equal("body" in summary.published!, false);
  assert.equal(JSON.stringify(summary).includes("PRIVATE DRAFT TITLE"), false);
  assert.equal(mergeArticleIndex(index).some(entry => entry.slug === post.slug), true);
  assert.equal(await readMediaSize(inlineId, db), inlineBytes.length);
  const parts = await Promise.all([0, mediaChunkBytes, mediaChunkBytes * 2].map(offset => readMediaChunk(inlineId, offset, db)));
  assert.deepEqual(Buffer.concat(parts as Buffer[]), inlineBytes);
  assert.equal(await readMediaSize("missing.webp", db), null);
  assert.equal(await readMediaChunk("missing.webp", 0, db), null);
  post = await writePost({ ...command, action: "unpublish", revision: post.revision }, db);
  assert.equal(await readMediaVisibility(coverId, db), false);
  assert.equal(await readMediaVisibility(inlineId, db), false);
  assert.equal(mergeArticleIndex(await readArticleIndex(db)).some(entry => entry.slug === post.slug), false);
  // Unpublished built-in overrides must continue suppressing the built-in copy.
  const seed = seedPost(articles[0]);
  const savedSeed = await writePost({ ...seed, action: "save" }, db);
  assert.equal(mergePublished(await readPublicPosts(db)).some(entry => entry.slug === seed.slug), true);
  await writePost({ ...savedSeed, action: "delete" }, db);
  assert.equal((await readPosts(db)).some(entry => entry.id === seed.id), false);
  assert.equal((await readAdminPosts(db)).some(entry => entry.slug === seed.slug), false);
  assert.equal(mergePublished(await readPublicPosts(db)).some(entry => entry.slug === seed.slug), false);
  assert.equal(mergeArticleIndex(await readArticleIndex(db)).some(entry => entry.slug === seed.slug), false);

  const untouched = seedPost(articles[1]);
  await writePost({ ...untouched, action: "delete" }, db);
  await assert.rejects(writePost({ ...untouched, action: "save" }, db), /changed/);
  assert.equal((await readAdminPosts(db)).some(entry => entry.slug === untouched.slug), false);
  assert.equal(mergePublished(await readPublicPosts(db)).some(entry => entry.slug === untouched.slug), false);
  assert.equal(mergeArticleIndex(await readArticleIndex(db)).some(entry => entry.slug === untouched.slug), false);

  const contested = seedPost(articles[2]);
  const writes = await Promise.allSettled(["save", "delete"].map(action => writePost({ ...contested, action }, db)));
  assert.equal(writes.filter(write => write.status === "fulfilled").length, 1);
  const stillListed = (await readAdminPosts(db)).some(entry => entry.slug === contested.slug);
  assert.equal(stillListed, writes[0].status === "fulfilled");
}
