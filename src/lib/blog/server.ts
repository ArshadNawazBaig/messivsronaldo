import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { mediaChunkBytes, mergeArticleIndex, mergePublished, readMediaChunk, readMediaSize } from "./store";
import { readArticleIndex, readMediaVisibility, readPublicPosts } from "./public-store";
import { articleIndexTag, articleTag, mediaVisibilityTag, publicDatabaseCacheKey, publicDataRevalidate } from "../public-cache";

const getPublicPosts = cache(unstable_cache(
  () => readPublicPosts(), ["public-blog-posts-en-v4", publicDatabaseCacheKey],
  { revalidate: publicDataRevalidate, tags: [articleTag] },
));
const getArticleIndex = cache(unstable_cache(
  () => readArticleIndex(), ["public-blog-index-en-v3", publicDatabaseCacheKey],
  { revalidate: publicDataRevalidate, tags: [articleIndexTag] },
));
export const getPublishedArticles = cache(async () => mergePublished(await getPublicPosts()));
export const getArticleNavigation = cache(async () => mergeArticleIndex(await getArticleIndex()));

export const getMediaVisibility = unstable_cache(
  (id: string) => readMediaVisibility(id), ["public-blog-media-visibility-en-v3", publicDatabaseCacheKey],
  { revalidate: publicDataRevalidate, tags: [mediaVisibilityTag] },
);
const getMediaSize = unstable_cache(
  (id: string) => readMediaSize(id), ["blog-media-size-v2", publicDatabaseCacheKey],
  { revalidate: 86400 },
);
// Bounded, JSON-safe chunks keep larger uploads under the cache entry limit.
// The route checks visibility/admin access before reading any cached bytes.
const getMediaChunk = unstable_cache(
  async (id: string, offset: number) => (await readMediaChunk(id, offset))?.toString("base64") ?? null,
  ["blog-media-chunk-v2", publicDatabaseCacheKey],
  { revalidate: 86400 },
);
export async function getMediaBytes(id: string): Promise<Buffer | null> {
  const size = await getMediaSize(id);
  if (size === null) return null;
  const chunks = await Promise.all(Array.from({ length: Math.ceil(size / mediaChunkBytes) },
    (_, index) => getMediaChunk(id, index * mediaChunkBytes)));
  if (chunks.some(chunk => chunk === null)) return null;
  return Buffer.concat(chunks.map(chunk => Buffer.from(chunk!, "base64")));
}
