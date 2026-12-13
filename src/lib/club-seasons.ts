import snapshot from "@/data/club-seasons.json";
import { calendarSummaryRows, type SummaryRow } from "./archive-summary";
import { ratio } from "./football";

// A separate reviewed snapshot: never add two calendar years to make a season.
// Since 2023/2024, Messi's sample follows the source's Ronaldo-season period.
export const clubSeasons = snapshot.seasons;
export const clubSeasonsReviewed = snapshot.reviewedAt;
export const clubSeasonEditorialRevisions: Record<string, string> = { "2008-2009": "2026-10-30" };
export type ClubSeason = (typeof clubSeasons)[number];
export const clubSeasonReviewDate = (season: ClubSeason) => season.updates?.reviewedAt ?? clubSeasonsReviewed;
export const shortSeason = (slug: string) => `${slug.slice(0, 4)}/${slug.slice(-2)}`;
export function clubSeasonTitle({ label, stats }: ClubSeason) {
  const { messi, ronaldo } = stats.goals;
  const topic = messi === ronaldo && messi > 0 ? `${messi} Club Goals Each` : "Club Goals, Assists & Stats";
  return `Messi vs Ronaldo ${label} – ${topic}`;
}
export const clubSeasonDescription = (season: ClubSeason) => `All club competitions in ${season.label} • Messi ${season.stats.goals.messi} goals and ${season.stats.assists.messi} assists • Ronaldo ${season.stats.goals.ronaldo} goals and ${season.stats.assists.ronaldo} assists. Compare minutes and goals per 90.`;

export function clubSeasonRows(season: ClubSeason): SummaryRow[] {
  return [...calendarSummaryRows(season.stats), {
    label: "Minutes per goal", decimals: 1, lowerIsBetter: true,
    values: { messi: ratio(season.stats.minutes.messi, season.stats.goals.messi), ronaldo: ratio(season.stats.minutes.ronaldo, season.stats.goals.ronaldo) },
  }];
}
