import "server-only";
import { createHash } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { revision } from "./admin/database";

export const statisticsTag = "rivalry-statistics-v2";
export const articleIndexTag = "rivalry-article-index-v2";
export const mediaVisibilityTag = "rivalry-media-visibility-v2";
export const articleTag = "rivalry-articles-v3-en";
// Normal publications expire tags immediately. A daily fallback avoids hourly
// regeneration of the same dataset across public pages.
export const publicDataRevalidate = 86400;
// Railway restores Next's build cache, but publications invalidate tags only
// on the running replica. A new deployment must read its own initial snapshot.
// Only the digest becomes part of a cache key, never database credentials.
export const publicDatabaseCacheKey = createHash("sha256")
  .update(process.env.DATABASE_URL || process.env.ADMIN_DATABASE_PATH || ".data/admin.sqlite")
  .update("\0")
  .update(process.env.RAILWAY_DEPLOYMENT_ID || "")
  .digest("hex");

export function revalidateArticles() {
  for (const tag of [articleTag, articleIndexTag, mediaVisibilityTag]) revalidateTag(tag, { expire: 0 });
}

// Compare lightweight revisions so no-op syncs do not flush the cache. Finally
// covers batches that publish some dates before a later date fails.
export async function withStatisticsRevalidation<T>(operation: () => Promise<T>): Promise<T> {
  const before = await revision();
  try { return await operation(); }
  finally {
    let changed = true;
    try { changed = await revision() !== before; } catch { /* A completed write may precede a database outage. */ }
    if (changed) {
      revalidateTag(statisticsTag, { expire: 0 });
      // Explicitly expire generated image responses as well as their source data.
      revalidatePath("/opengraph-image/dark");
    }
  }
}
