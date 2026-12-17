import { z } from "zod";
import { matchSchema, type MatchRecord } from "./admin/model";

// Stable PitchAPI identifiers. In particular, never match a reserve team,
// another Ronaldo or a similarly named league by substring.
const players = {
  messi: { id: "p_1mZO3B", club: "t_1rgPN4", country: "t_0WmIZB", league: "l_0eg6C9" },
  ronaldo: { id: "p_3yEwhj", club: "t_3sZ7Ha", country: "t_4UU5r1", league: "l_0Lpz1f" },
};
type Player = keyof typeof players;
const worldCup = "l_1XLtP0";
const team = z.object({ id: z.string(), name: z.string().trim().min(1).max(80) });
const score = z.number().int().nonnegative().nullable();
const fixture = z.object({
  id: z.string().regex(/^m_[a-zA-Z0-9]+$/), league: team,
  home_team: team, away_team: team, time_utc: z.iso.datetime(),
  status: z.string(), score_home: score, score_away: score,
});
export type Fixture = z.infer<typeof fixture>;
export type PitchRequest = (path: string) => Promise<unknown>;

export function pitchClient(key: string): PitchRequest {
  return async path => {
    const response = await fetch("https://api.pitchapi.dev/v1/" + path, {
      headers: { "X-API-KEY": key }, redirect: "error", cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`PitchAPI request failed (${response.status})`);
    return (await response.json()).data;
  };
}

export function participants(match: Fixture) {
  return (Object.keys(players) as Player[]).flatMap(player => {
    const ids = players[player];
    const international = match.league.id === worldCup;
    if (!international && match.league.id !== ids.league) return [];
    const teamId = international ? ids.country : ids.club;
    const home = match.home_team.id === teamId;
    if (!home && match.away_team.id !== teamId) return [];
    return [{ player, id: ids.id, teamId, home, international }];
  });
}

export async function pitchFixtures(request: PitchRequest, date: string) {
  const day = z.object({ date: z.literal(date), matches: z.array(z.unknown()) })
    .parse(await request(`date/${date}?status=all`));
  return day.matches.flatMap(item => {
    const m = fixture.safeParse(item);
    return m.success && m.data.time_utc.startsWith(date) && participants(m.data).length ? [m.data] : [];
  });
}

const playerLine = z.object({
  player: z.object({ id: z.string() }), team_id: z.string(),
  stats: z.array(z.object({ key: z.string(), stats: z.record(z.string(), z.unknown()) })),
});
const statistic = z.object({ key: z.string(), stat: z.object({ value: z.number().int().nonnegative() }) });
const event = z.object({
  event_type: z.string(), period: z.string().nullish(), team_id: z.string().nullish(),
  player: z.object({ id: z.string() }).nullish(), is_own_goal: z.boolean(), is_penalty: z.boolean(),
});

// Only publish from finished score sheets. Never accumulate live snapshots.
export async function finishedRecords(request: PitchRequest, match: Fixture): Promise<MatchRecord[]> {
  if (match.status !== "finished" || match.score_home === null || match.score_away === null) return [];
  const path = `matches/${match.id}`;
  const details = z.object({match_id: z.literal(match.id), events: z.array(event)}).parse(await request(path + "/events"));
  const goals = details.events.filter(e => e.event_type === "goal");
  if (details.events.some(e => /shootout|penalties/i.test(e.period || "")) ||
    goals.length !== match.score_home + match.score_away ||
    goals.filter(e => e.team_id === match.home_team.id).length !== match.score_home ||
    goals.filter(e => e.team_id === match.away_team.id).length !== match.score_away) {
    throw new Error("Unverified PitchAPI score");
  }
  const rows = z.array(z.unknown()).parse(await request(path + "/players"));
  return participants(match).map(({ player, id, teamId, home, international }) => {
    const matches = rows.map(r => playerLine.safeParse(r)).filter(r =>
      r.success && r.data.team_id === teamId && r.data.player.id === id);
    const line = matches[0];
    if (matches.length !== 1 || !line.success) throw new Error("Missing PitchAPI player");
    const fields = line.data.stats.find(s => s.key === "top_stats")?.stats ?? {};
    const stats = Object.values(fields).map(s => statistic.safeParse(s));
    const stat = (key: string) => stats.find(s => s.success && s.data.key === key)?.data?.stat.value;
    const scored = goals.filter(g => g.team_id === teamId && g.player?.id === id && !g.is_own_goal);
    const minutes = stat("minutes_played");
    if (!minutes || stat("goals") !== scored.length) throw new Error("Unverified PitchAPI appearance");
    return matchSchema.parse({
      id: `pitch:${match.id}:${player}`, player, date: match.time_utc.slice(0, 10),
      team: international ? (player === "messi" ? "Argentina" : "Portugal") : (player === "messi" ? "Inter Miami" : "Al Nassr"),
      opponent: (home ? match.away_team : match.home_team).name,
      competition: match.league.name, category: international ? "world-cup" : "league",
      goals: scored.length, assists: stat("assists"), minutes, appearances: 1,
      penalties: scored.filter(g => g.is_penalty).length, headToHead: participants(match).length === 2,
      source: `https://api.pitchapi.dev/v1/${path}`, provider: "pitchapi",
      note: `PitchAPI match ${match.id}. Final score and player goals checked against the event list.`,
    });
  });
}
