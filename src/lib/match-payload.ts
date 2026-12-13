import type { Appearance } from "./match-history";

type MatchRow = [
  date: string, player: Appearance["player"], team: number, opponent: number,
  competition: number, stage: number, goals: number, score: Appearance["score"], career: number,
];

export type MatchPayload = { labels: string[]; rows: MatchRow[] };

// The interactive filters need the whole archive, including matches outside
// the initial page. Send recurring labels once and only include public fields.
export function packMatches(matches: (Appearance & { career: number })[]): MatchPayload {
  const labels: string[] = [];
  const ids = new Map<string, number>();
  function label(value: string) {
    const id = ids.get(value);
    if (id !== undefined) return id;
    const position = labels.push(value) - 1;
    ids.set(value, position);
    return position;
  }
  const rows = matches.map((m): MatchRow => [
    m.date, m.player, label(m.team), label(m.opponent), label(m.competition), label(m.stage), m.goals, m.score, m.career,
  ]);
  return { labels, rows };
}

export function unpackMatches({ labels, rows }: MatchPayload): Appearance[] {
  return rows.map(([date, player, team, opponent, competition, stage, goals, score, career]) => ({
    date, player, team: labels[team], opponent: labels[opponent], competition: labels[competition],
    stage: labels[stage], goals, score, career,
  }));
}
