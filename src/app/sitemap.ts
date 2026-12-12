import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getPublishedData } from "@/lib/server-data";
import { getPublicPages } from "@/lib/public-pages";
import { getPublishedArticles } from "@/lib/blog/server";
export const revalidate = 86400;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ calendarYears, snapshotDate }, articles] = await Promise.all([getPublishedData(), getPublishedArticles()]);
  return getPublicPages(calendarYears, snapshotDate, articles).map(page => ({
    url: page.path === "/" ? siteUrl : siteUrl + page.path,
    ...(page.updated ? { lastModified: page.updated } : {}),
  }));
}
