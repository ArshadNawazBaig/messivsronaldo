import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { packStats, type StatsPayload } from "./stats-payload";
import type { PublishedData } from "./published-data";
import { createPublishedDataCache } from "./published-data-cache";
import { readSnapshot } from "./admin/database";
import { withReviewedMatches } from "./reviewed-matches";
import { datasetVersion } from "./data";
import { publicDatabaseCacheKey, publicDataRevalidate, statisticsTag } from "./public-cache";

async function readPublishedSnapshot() {
  return withReviewedMatches(await readSnapshot());
}

const getCachedPublishedSnapshot = unstable_cache(
  readPublishedSnapshot, ["published-football-snapshot-v4", datasetVersion, publicDatabaseCacheKey],
  { revalidate: publicDataRevalidate, tags: [statisticsTag] },
);
// Local previews may receive database imports outside the admin API. Read the
// current snapshot on each request there; production retains tagged caching.
export const getPublishedSnapshot = cache(process.env.NODE_ENV === "development"
  ? readPublishedSnapshot
  : getCachedPublishedSnapshot);
const calculatePublishedData = createPublishedDataCache();
export const getPublishedData = cache(async () => calculatePublishedData(await getPublishedSnapshot()));

// Always read the tagged snapshot first. A publication produces a new data
// object, so regenerated pages cannot pick up an older packed response.
const payloads = new WeakMap<PublishedData, StatsPayload>();
export async function getStatsPayload() {
  const data = await getPublishedData();
  const cached = payloads.get(data);
  if (cached) return cached;
  const payload = packStats(data);
  payloads.set(data, payload);
  return payload;
}

export async function getPublishedVersion() {
  const { revision } = await getPublishedSnapshot();
  return revision ? `${datasetVersion}+r${revision}` : datasetVersion;
}
