import { clubSeasons, shortSeason } from "./club-seasons";
import { ratio, type PlayerId, type Stats } from "./football";
import type { CalendarYear } from "./published-data";
import type { ChartValues } from "./chart-data";

export type Period = {
  id: string;
  label: string;
  href: string;
  stats: Stats;
  incomplete: boolean;
  aligned: boolean;
};

export const seasonPeriods: Period[] = clubSeasons.map(season => ({
  id: season.slug, label: shortSeason(season.slug), href: `/club-stats/${season.slug}`,
  stats: season.stats, incomplete: season.inProgress, aligned: season.alignedPeriod,
}));

export function yearPeriods(years: CalendarYear[], currentYear: number): Period[] {
  return years.map(({ year, career }) => ({
    id: String(year), label: String(year), href: `/seasons/${year}`, stats: career,
    incomplete: year === currentYear, aligned: false,
  }));
}

export type Selection = {
  mode: "club" | "year";
  messi: string;
  ronaldo: string;
  rate: boolean;
};

export const defaults: Record<Selection["mode"], Selection> = {
  club: { mode: "club", messi: "2011-2012", ronaldo: "2014-2015", rate: false },
  year: { mode: "year", messi: "2012", ronaldo: "2013", rate: false },
};

export function selectionHash({ mode, messi, ronaldo, rate }: Selection) {
  return `#mode=${mode}&messi=${messi}&ronaldo=${ronaldo}&per90=${rate ? 1 : 0}`;
}

export function parseSelection(hash: string, years: Period[]): Selection {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const mode = params.get("mode") === "year" ? "year" : "club";
  const periods = mode === "year" ? years : seasonPeriods;
  const pick = (player: PlayerId) => {
    const id = params.get(player);
    return periods.find(period => period.id === id)?.id ?? defaults[mode][player];
  };
  return { mode, messi: pick("messi"), ronaldo: pick("ronaldo"), rate: params.get("per90") === "1" };
}

export type DuelRow = { label: string; values: ChartValues; decimals: number };

export function comparisonRows(messi: Stats, ronaldo: Stats, rate: boolean): DuelRow[] {
  const row = (label: string, read: (stats: Stats, player: PlayerId) => number, scale = rate) => {
    const value = (stats: Stats, player: PlayerId) => scale
      ? ratio(read(stats, player) * 90, stats.minutes[player]) : read(stats, player);
    return {
      label: scale ? `${label} per 90` : label, decimals: scale ? 2 : 0,
      values: { messi: value(messi, "messi"), ronaldo: value(ronaldo, "ronaldo") },
    };
  };
  return [
    row("Goals", (s, p) => s.goals[p]),
    row("Assists", (s, p) => s.assists[p]),
    row("Goals + assists", (s, p) => s.goals[p] + s.assists[p]),
    row("Appearances", (s, p) => s.appearances[p], false),
    row("Minutes played", (s, p) => s.minutes[p], false),
  ];
}

export function formatStat(value: number | null, decimals = 0) {
  return value === null ? "—" : value.toLocaleString("en-US", {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  });
}
