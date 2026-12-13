import type { PublishedData } from "./published-data";
import { scoringProjection } from "./calculator";

export const peakYearStudyUpdated = "2026-10-07";
export const peakYearStudyDownload = "/api/research/peak-calendar-years";

// Both samples use January–December senior club + country appearances. Rates
// are derived from unrounded inputs; scaling a rate is not a prediction.
export function peakYearStudy(data: PublishedData) {
  return ([{ player: "messi", name: "Lionel Messi", year: 2012 }, { player: "ronaldo", name: "Cristiano Ronaldo", year: 2013 }] as const).flatMap(sample => {
    const year = data.calendarYears.find(record => record.year === sample.year);
    if (!year) return [];
    const record = { goals: year.career.goals[sample.player], appearances: year.career.appearances[sample.player], minutes: null };
    return [{ ...sample, ...record, perAppearance: scoringProjection(record, "appearances", 1),
      over50: scoringProjection(record, "appearances", 50) }];
  });
}

export function peakYearStudyCsv(data: PublishedData) {
  const rows = peakYearStudy(data);
  const fields = ["player", "calendar_year", "scope", "goals", "appearances", "goals_per_appearance", "scenario_appearances", "scenario_goals", "formula", "analysis_updated", "limitation"];
  const escape = (value: string | number | null) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [fields, ...rows.map(row => [row.name, row.year, "Senior club + country; January–December", row.goals, row.appearances, row.perAppearance, 50, row.over50, "goals / appearances * 50", peakYearStudyUpdated, "Arithmetic scenario; not a forecast or an adjustment for opposition, team strength or minutes per appearance."])].map(row => row.map(escape).join(",")).join("\r\n") + "\r\n";
}
