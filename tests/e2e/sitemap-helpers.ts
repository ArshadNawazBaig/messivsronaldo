import { getPublicPages } from "../../src/lib/public-pages";
import { calendarYears, snapshotDate } from "../../src/lib/data";

export const expectedSitemapPaths = getPublicPages(calendarYears, snapshotDate).map(page => page.path);
export const expectedSitemapSize = expectedSitemapPaths.length;
