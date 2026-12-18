import type Database from "better-sqlite3";
import type { ISql } from "postgres";
import { randomUUID } from "node:crypto";
import { postgresStore } from "../admin/database";
import { store } from "../admin/store";
import { AdminError } from "../admin/model";
import { articles } from "../articles";
import { sources } from "../data";
import type { Article } from "../article-types";
import { commandSchema, documentImages, publishedArticle, seedDraft, validatePublication, type BlogCommand, type BlogPost } from "./model";

export type ArticleSummary = Pick<Article, "slug" | "title" | "published" | "managed">;
export type PublishedPost<T = Article> = { id?: string; locale: string; slug: string; deleted: boolean; published: T | null };
const seedIdPrefix = "seed:en:";
const seedPrefix = "blog-seed:en:";
export const blogWriteMetadata = Symbol("blogWriteMetadata");
export type BlogWriteResult = BlogPost & { [blogWriteMetadata]?: { slugChanged: boolean } };

export async function readPosts(db?: Database.Database): Promise<BlogPost[]> {
  const pg = db ? null : await postgresStore();
  const rows = pg ? await pg`SELECT data FROM blog_posts WHERE locale='en' ORDER BY id`
    : (db ?? store()).prepare("SELECT data FROM blog_posts WHERE locale='en' ORDER BY id").all() as { data: string }[];
  return rows.map(row => JSON.parse(row.data));
}

// A built-in article is supplied by the app until its first edit or deletion.
// Keep the original seed slug disabled even if the editable article gets a new slug.
function seedSlugFor(id: string) { return id.startsWith(seedIdPrefix) ? id.slice(seedIdPrefix.length) : undefined; }
export async function disabledSeedSlugs(db?: Database.Database) {
  const pg = db ? null : await postgresStore();
  const pattern = seedPrefix + "%";
  const rows = pg ? await pg`SELECT key FROM settings WHERE key LIKE ${pattern} AND value IN ('deleted','edited')`
    : (db ?? store()).prepare("SELECT key FROM settings WHERE key LIKE ? AND value IN ('deleted','edited')").all(pattern) as { key: string }[];
  return new Set<string>(rows.map(row => row.key.slice(seedPrefix.length)));
}

export async function readAdminPosts(db?: Database.Database) {
  const posts = await readPosts(db);
  const excluded = await disabledSeedSlugs(db);
  for (const post of posts) excluded.add(post.slug);
  return [...posts, ...articles.filter(article => !excluded.has(article.slug)).map(seedPost)];
}

export function seedPost(article: Article): BlogPost {
  const draft = seedDraft(article);
  draft.citations = [...article.sourceIds.map(id => ({ title: sources[id].title, url: sources[id].url })), ...draft.citations];
  if (article.slug === "why-assist-totals-differ") draft.citations.push({ title: "Opta event definitions", url: "https://www.statsperform.com/opta-event-definitions/" });
  return { id: `seed:en:${article.slug}`, locale: "en", slug: article.slug, revision: 0, draft, published: article, deleted: false, createdAt: article.published ?? "2026-09-21", updatedAt: article.updated ?? "2026-09-21", draftChanged: false };
}
function mergePublishedEntries<T extends Pick<Article, "slug" | "published">>(posts: readonly PublishedPost<T>[], seeds: readonly T[]): T[] {
  const englishPosts = posts.filter(post => post.locale === "en");
  const slugsFor = (post: PublishedPost<T>) => [
    post.slug,
    ...(post.id?.startsWith(seedIdPrefix) ? [post.id.slice(seedIdPrefix.length)] : []),
  ];
  const overrides = new Map(englishPosts.flatMap(post => slugsFor(post).map(slug => [slug, post] as const)));
  const result = seeds.flatMap(article => {
    const post = overrides.get(article.slug);
    return post ? post.published && !post.deleted ? [post.published] : [] : [article];
  });
  const seedSlugs = new Set(seeds.map(article => article.slug));
  return [...result, ...englishPosts.filter(post => !slugsFor(post).some(slug => seedSlugs.has(slug)) && !post.deleted && post.published).map(post => post.published!)].sort((a, b) => (b.published ?? "2026-09-21").localeCompare(a.published ?? "2026-09-21"));
}
export function mergePublished(posts: readonly PublishedPost[], seeds: readonly Article[] = articles): Article[] {
  return mergePublishedEntries(posts, seeds);
}
export function mergeArticleIndex(posts: readonly PublishedPost<ArticleSummary>[]): ArticleSummary[] {
  return mergePublishedEntries(posts, articles.map(({ slug, title, published, managed }) => ({ slug, title, published, managed })));
}
async function persistPost(command: BlogCommand, post: BlogPost | null, saved: boolean, db?: Database.Database) {
  const { id, locale, slug, revision } = command;
  const pg = db ? null : await postgresStore();
  const data = JSON.stringify(post);
  const conflict = () => new AdminError("The article changed or its URL is already in use. Reload before trying again.", 409);
  // The setting serializes edits/deletes of the built-in article while its
  // database override may use a different, user-edited slug.
  const seedSlug = seedSlugFor(id);
  const updateSeed = !!seedSlug;
  const state = post ? "edited" : "deleted";
  const key = seedPrefix + (seedSlug ?? slug);
  if (pg) {
    const write = async (sql: ISql) => {
      if (updateSeed) {
        const claimed = await sql`INSERT INTO settings (key,value) VALUES (${key},${state})
          ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE ${saved} RETURNING key`;
        if (!claimed.length) throw conflict();
      }
      if (!post && !saved) return; // Untouched built-in article.
      const rows = !post
        ? await sql`DELETE FROM blog_posts WHERE id=${id} AND locale=${locale} AND slug=${slug} AND revision=${revision} RETURNING id`
        : saved
          ? await sql`UPDATE blog_posts SET slug=${post.slug},revision=${post.revision},data=${data} WHERE id=${id} AND revision=${revision} RETURNING id`
          : await sql`INSERT INTO blog_posts (id,locale,slug,revision,data) VALUES (${id},${locale},${slug},${post.revision},${data}) ON CONFLICT DO NOTHING RETURNING id`;
      if (!rows.length) throw conflict();
    };
    if (updateSeed) await pg.begin(write);
    else await write(pg);
  } else {
    const sqlite = db ?? store();
    const write = () => {
      if (updateSeed) {
        const claimed = sqlite.prepare(`INSERT INTO settings (key,value) VALUES (?,?)
          ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE ?`).run(key, state, Number(saved));
        if (!claimed.changes) throw conflict();
      }
      if (!post && !saved) return;
      const result = !post
        ? sqlite.prepare("DELETE FROM blog_posts WHERE id=? AND locale=? AND slug=? AND revision=?").run(id, locale, slug, revision)
        : saved
          ? sqlite.prepare("UPDATE blog_posts SET slug=?,revision=?,data=? WHERE id=? AND revision=?").run(post.slug, post.revision, data, id, revision)
          : sqlite.prepare("INSERT OR IGNORE INTO blog_posts (id,locale,slug,revision,data) VALUES (?,?,?,?,?)").run(id, locale, slug, post.revision, data);
      if (!result.changes) throw conflict();
    };
    if (updateSeed) sqlite.transaction(write).immediate();
    else write();
  }
}

export function writePost<T extends { action: Exclude<BlogCommand["action"], "delete"> }>(input: T, db?: Database.Database): Promise<BlogWriteResult>;
export function writePost(input: unknown, db?: Database.Database): Promise<BlogWriteResult | null>;
export async function writePost(input: unknown, db?: Database.Database): Promise<BlogPost | null> {
  const command = commandSchema.parse(input);
  const pg = db ? null : await postgresStore();
  const savedRow = pg ? (await pg`SELECT data FROM blog_posts WHERE id=${command.id}`)[0]
    : (db ?? store()).prepare("SELECT data FROM blog_posts WHERE id=?").get(command.id) as { data: string } | undefined;
  const saved: BlogPost | undefined = savedRow ? JSON.parse(savedRow.data) : undefined;
  const seedSlug = seedSlugFor(command.id);
  const disabled = await disabledSeedSlugs(db);
  const builtIn = articles.find(article => article.slug === command.slug);
  const original = seedSlug ? articles.find(article => article.slug === seedSlug) : undefined;
  if (builtIn && builtIn.slug !== original?.slug && !disabled.has(command.slug)) throw new AdminError("That URL belongs to an existing article. Open it from the article list.", 409);
  if (!original && !/^[a-f0-9-]{36}$/.test(command.id)) throw new AdminError("Invalid article ID.");
  const prior = saved ?? (original ? seedPost(original) : undefined);
  if ((prior?.revision ?? 0) !== command.revision) throw new AdminError("This article changed in another session. Reload it before saving again.", 409);
  if (prior?.locale !== undefined && prior.locale !== command.locale) throw new AdminError("The article language cannot change after the first save.");
  if (prior && prior.slug !== command.slug && !["save", "publish"].includes(command.action)) throw new AdminError("Change the article URL while saving or publishing the article.");
  const conflicting = pg ? (await pg`SELECT EXISTS(SELECT 1 FROM blog_posts WHERE locale=${command.locale} AND slug=${command.slug} AND id<>${command.id}) AS found`)[0]
    : (db ?? store()).prepare("SELECT EXISTS(SELECT 1 FROM blog_posts WHERE locale=? AND slug=? AND id<>?) AS found").get(command.locale, command.slug, command.id) as { found: number };
  if (conflicting.found) throw new AdminError("An article already uses this URL, including articles in Trash.", 409);
  if (!prior && !["save", "publish"].includes(command.action)) throw new AdminError("Save the article first.");
  if (command.action === "delete") {
    await persistPost(command, null, !!saved, db);
    return null;
  }
  // Only drafts left in Trash by older versions can be restored.
  if (command.action === "restore" && !prior?.deleted) throw new AdminError("This article is not in Trash.", 409);
  if (prior?.deleted && command.action !== "restore") throw new AdminError("Restore this article from Trash before editing it.");
  if (["save", "publish"].includes(command.action) && !command.draft) throw new AdminError("Article content is required.");
  const now = new Date().toISOString();
  const post: BlogPost = { ...prior, id: command.id, locale: command.locale, slug: command.slug, createdAt: prior?.createdAt ?? now, draftChanged: false, deleted: false, published: prior?.published ?? null, draft: ["save", "publish"].includes(command.action) ? command.draft! : prior!.draft, revision: command.revision + 1, updatedAt: now };
  if (command.action === "save" || command.action === "publish") {
    const imagePaths = [...documentImages(post.draft.body), ...(post.draft.image ? [post.draft.image.path] : [])];
    for (const path of new Set(imagePaths.filter(path => path.startsWith("/media/blog/")))) {
      if (await readMediaSize(path.split("/").at(-1)!, db) === null) throw new AdminError("An image is missing. Replace it with a direct image link or remove it before saving.");
    }
    post.draftChanged = true;
    if (command.action === "save" && post.published && post.published.slug !== post.slug) post.published = { ...post.published, slug: post.slug };
  }
  if (command.action === "publish") {
    try { validatePublication(post.draft); } catch (error) { throw new AdminError((error as Error).message, 422); }
    post.published = publishedArticle(post, now, original); post.draftChanged = false;
  }
  if (command.action === "unpublish" || command.action === "restore") { post.published = null; post.deleted = false; post.draftChanged = true; }
  try { await persistPost(command, post, !!saved, db); }
  catch (error) {
    if (error instanceof AdminError) throw error;
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
    if (code === "23505" || code === "SQLITE_CONSTRAINT_UNIQUE" || code === "SQLITE_CONSTRAINT") throw new AdminError("An article already uses this URL, including articles in Trash.", 409);
    throw new AdminError("The article could not be saved. Your changes are still in the editor.", 503);
  }
  Object.defineProperty(post, blogWriteMetadata, { value: { slugChanged: !!prior && prior.slug !== post.slug }, enumerable: false });
  return post;
}
export async function saveMedia(data: Buffer, db?: Database.Database) {
  const id = `${randomUUID()}.webp`; const now = new Date().toISOString();
  const pg = db ? null : await postgresStore();
  if (pg) await pg`INSERT INTO blog_media (id,data,created_at) VALUES (${id},${data},${now})`;
  else (db ?? store()).prepare("INSERT INTO blog_media (id,data,created_at) VALUES (?,?,?)").run(id, data, now);
  return `/media/blog/${id}`;
}
export async function readMedia(id: string, db?: Database.Database): Promise<Buffer | null> {
  const pg = db ? null : await postgresStore();
  const row = pg ? (await pg`SELECT data FROM blog_media WHERE id=${id}`)[0] : (db ?? store()).prepare("SELECT data FROM blog_media WHERE id=?").get(id) as { data: Buffer } | undefined;
  return row?.data ?? null;
}
export async function readMediaSize(id: string, db?: Database.Database): Promise<number | null> {
  const pg = db ? null : await postgresStore();
  const row = pg ? (await pg`SELECT octet_length(data) AS size FROM blog_media WHERE id=${id}`)[0]
    : (db ?? store()).prepare("SELECT length(data) AS size FROM blog_media WHERE id=?").get(id) as { size: number } | undefined;
  return row?.size ?? null;
}
export const mediaChunkBytes = 512 * 1024;
export async function readMediaChunk(id: string, offset: number, db?: Database.Database): Promise<Buffer | null> {
  const pg = db ? null : await postgresStore();
  const row = pg ? (await pg`SELECT substring(data FROM ${offset + 1}::int FOR ${mediaChunkBytes}::int) AS data FROM blog_media WHERE id=${id}`)[0]
    : (db ?? store()).prepare("SELECT substr(data,?,?) AS data FROM blog_media WHERE id=?").get(offset + 1, mediaChunkBytes, id) as { data: Buffer } | undefined;
  return row?.data ?? null;
}
export function mediaIsPublic(id: string, posts: readonly BlogPost[]): boolean {
  const path = `/media/blog/${id}`;
  return posts.some(post => post.locale === "en" && !post.deleted && post.published && (post.published.image?.path === path || (post.published.body && documentImages(post.published.body).includes(path))));
}
