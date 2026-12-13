// Loaded only by the server pages that display match evidence.
import history from "@/data/match-history.json";
import reports from "@/data/match-reports.json";
import { snapshotDate } from "./data";
import type { MatchRecord } from "./admin/model";
import type { Appearance } from "./match-history";

type SourcedAppearance = Appearance & { ref: string };

function appearance(row: (typeof history)[number]): SourcedAppearance {
  const { player, score } = row;
  if ((player !== "messi" && player !== "ronaldo") || score.length !== 2 || score[0] < row.goals) {
    throw new Error(`Invalid match evidence for ${player}, ${row.date}`);
  }
  return { ...row, player, score: [score[0], score[1]] };
}

const datedReports = reports.map(appearance);
const byDate = (a: Appearance, b: Appearance) => b.date.localeCompare(a.date) || a.player.localeCompare(b.player);

export function publishedMatches(records: MatchRecord[]) {
  const included = new Set<string>();
  const rows: SourcedAppearance[] = [];
  for (const record of records) {
    if (record.date <= snapshotDate || included.has(record.id)) continue;
    included.add(record.id);
    const { player, date, team, opponent, competition, goals } = record;
    // Only attach a second source when it corroborates this exact published row.
    // A correction must never inherit a stale score, round or link.
    const report = datedReports.find(row => row.date === date && row.player === player &&
      row.team === team && row.opponent === opponent && row.competition === competition && row.goals === goals);
    rows.push(report ?? { player, date, team, opponent, competition, goals, score: null,
      stage: record.category === "league" ? "League" : "", ref: record.source });
  }
  return rows.sort(byDate);
}

export function matchSource({ ref, player }: SourcedAppearance) {
  const id = ref.slice(ref.indexOf(":") + 1);
  if (ref.startsWith("cap:")) return {
    href: `https://www.rsssf.org/miscellaneous/${player === "messi" ? "messi" : "cronaldo"}-intlg.html`,
    label: `Cap ${id}`,
  };
  if (ref.startsWith("uefa:")) return { href: `https://www.uefa.com/uefachampionsleague/match/${id}/`, label: "UEFA" };
  if (ref.startsWith("tm:")) return { href: `https://www.transfermarkt.co.uk/${id}`, label: "Match report" };
  if (ref.startsWith("espn:")) return { href: `https://www.espn.com/soccer/match/_/gameId/${id}`, label: "ESPN" };
  return { href: ref, label: "Source" };
}

export function sourcedMatches(records: MatchRecord[]) {
  return [...history.map(appearance), ...publishedMatches(records)];
}

export function matchHistory(records: MatchRecord[]): Appearance[] {
  const totals = { messi: 0, ronaldo: 0 };
  // Count the full history before applying any year, opponent or stage filters.
  return sourcedMatches(records)
    .sort((a, b) => byDate(b, a))
    .map(({ player, date, team, opponent, competition, stage, score, goals }) => {
      totals[player] += goals;
      // Send only the match data to public pages. Keep verification references on the server.
      return { player, date, team, opponent, competition, stage, score, goals, career: totals[player] };
    })
    .reverse();
}
