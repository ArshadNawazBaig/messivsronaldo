import type { Pair, PlayerId } from "./football";

export type Appearance = {
  date: string;
  player: PlayerId;
  team: string;
  opponent: string;
  competition: string;
  stage: string;
  goals: number;
  career?: number;
  /** Team first. Shootout kicks never count. */
  score: readonly [number, number] | null;
};

export const knockoutRounds = ["Final", "Semi-final", "Quarter-final", "Round of 16", "Round of 32", "Fourth round", "Play-off", "Knockout"];
export const matchViews = {
  matches: "Matches",
  opponents: "Opponents",
  knockout: "Big games",
  points: "Points won",
};
export type MatchView = keyof typeof matchViews;
export const matchPaths: Record<MatchView, string> = {
  matches: "/match-history",
  opponents: "/goals-by-opponent",
  knockout: "/big-games",
  points: "/points-contribution",
};
export function viewForPath(path: string) {
  return (Object.keys(matchPaths) as MatchView[]).find(key => matchPaths[key] === path);
}
export type MatchFilter = {
  view: MatchView;
  opponent: string;
  competition: string;
  year: string;
  player: string;
  stage: string;
};
export const defaultFilter: MatchFilter = { view: "matches", opponent: "", competition: "", year: "", player: "", stage: "" };

export function matchHash(filters: MatchFilter) {
  const query = new URLSearchParams(Object.entries(filters).filter(([key, value]) => key !== "view" && value)).toString();
  return query ? "#" + query : "";
}

export function readFilters(hash: string, competitions: string[], years: string[], view: MatchView = "matches"): MatchFilter {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const option = (key: string, allowed: string[]) => {
    const value = params.get(key) ?? "";
    return allowed.includes(value) ? value : "";
  };
  return {
    view,
    opponent: (params.get("opponent") ?? "").slice(0, 80),
    competition: option("competition", competitions),
    year: option("year", years),
    player: option("player", ["messi", "ronaldo"]),
    stage: view === "knockout" ? option("stage", knockoutRounds) : "",
  };
}

function points(difference: number) {
  return difference > 0 ? 3 : difference === 0 ? 1 : 0;
}

/** Hold all other goals constant. A goal turning a draw into a win earns two extra points. */
export function pointsAdded({ score, stage, goals, competition }: Pick<Appearance, "score" | "stage" | "goals" | "competition">) {
  if (competition === "Leagues Cup") return null; // Bonus points for shootout wins.
  if (!score || !["League", "Group", "Qualifying"].includes(stage)) return null;
  const difference = score[0] - score[1];
  return points(difference) - points(difference - goals);
}

function searchKey(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const opponentAliases = new Map([
  ["psg", "paris saint germain"], ["man utd", "manchester united"],
  ["man united", "manchester united"], ["atletico madrid", "atletico de madrid"],
]);

export function filterMatches(rows: Appearance[], filters: MatchFilter) {
  const { year, competition, player, view, stage } = filters;
  const search = searchKey(filters.opponent);
  const query = opponentAliases.get(search) ?? search;
  // A group opened from the opponent list must not pick up similarly named teams.
  const exact = query && rows.some(row => searchKey(row.opponent) === query);
  return rows.filter(row =>
    (!player || row.player === player)
    && (!year || row.date.startsWith(year))
    && (!competition || row.competition === competition)
    && (view !== "points" || pointsAdded(row) !== null)
    && (view !== "knockout" || (stage ? row.stage === stage : knockoutRounds.includes(row.stage)))
    && (!query || (exact ? searchKey(row.opponent) === query : searchKey(row.opponent).includes(query)))
  );
}

export function opponentTotals(rows: Appearance[]) {
  const teams = new Map<string, Record<PlayerId, number | null>>();
  for (const { opponent, player, goals } of rows) {
    const scores = teams.get(opponent) ?? { messi: null, ronaldo: null };
    scores[player] = (scores[player] ?? 0) + goals;
    teams.set(opponent, scores);
  }
  const sum = (scores: Record<PlayerId, number | null>) => (scores.messi ?? 0) + (scores.ronaldo ?? 0);
  return [...teams].sort(([a, left], [b, right]) => sum(right) - sum(left) || a.localeCompare(b, "en"));
}

// Work back from the same published totals shown on the home page. Historical
// appearances provide evidence only, never an extra contribution to the baseline.
export function raceProgress(latestFirst: Appearance[], current: Pair) {
  const totals = { ...current };
  return latestFirst.map(match => {
    const total = totals[match.player];
    totals[match.player] -= match.goals;
    return { ...match, total, remaining: Math.max(0, 1000 - total) };
  });
}

export function yearlyExamples(rows: Appearance[]) {
  const byYear: Record<string, Partial<Record<PlayerId, Appearance>>> = {};
  for (const match of rows) {
    const year = match.date.slice(0, 4);
    const chosen = byYear[year] ??= {};
    if (match.goals > (chosen[match.player]?.goals ?? -1)) chosen[match.player] = match;
  }
  return byYear;
}
