import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { runDailySync } from "../src/lib/admin/daily-sync";
import { mergeDate } from "../src/lib/admin/service";
import { readRecords, revision, saveConnection, store } from "../src/lib/admin/store";
import { finishedRecords, pitchFixtures, type Fixture, type PitchRequest } from "../src/lib/pitch";

process.env.ADMIN_DATABASE_PATH = ":memory:";
process.env.ADMIN_SESSION_SECRET = "test-only-secret-for-daily-sync-credentials";
delete process.env.DATABASE_URL;
delete process.env.RAILWAY_ENVIRONMENT_ID;
delete process.env.VERCEL;

const date = "2026-12-16";
const game: Fixture = {
  id: "m_3aIT3x", time_utc: date + "T16:00:00Z", status: "finished", score_home: 2, score_away: 4,
  league: { id: "l_0Lpz1f", name: "Saudi Pro League" },
  home_team: { id: "t_2TmqKN", name: "Al-Fayha" }, away_team: { id: "t_3sZ7Ha", name: "Al Nassr FC" },
};
const id = "p_3yEwhj";
const goals = ["simakan", "samu", "lazaro", id, "semedo", id].map((player, i) => ({
  event_type: "goal", period: i < 2 ? "FirstHalf" : "SecondHalf", is_own_goal: false, is_penalty: false,
  player: { id: player }, team_id: [2, 4].includes(i) ? game.home_team.id : game.away_team.id,
}));
const value = (key: string, n: number) => ({ key, stat: { value: n } });
const stats = { Goals: value("goals", 2), Assists: value("assists", 0), Minutes: value("minutes_played", 90) };
const players = [{ player: { id }, team_id: game.away_team.id, stats: [{ key: "top_stats", stats }] }];
const events = { match_id: game.id, events: goals };
const final: PitchRequest = async path => path.endsWith("events") ? events : players;

const now = new Date("2026-12-17T08:00:00Z");
beforeEach(() => {
  for (const table of ["settings", "matches", "runs", "locks"]) store().prepare(`DELETE FROM ${table}`).run();
  store().prepare("UPDATE state SET revision=0").run();
});

test("the daily feed ignores an unrelated team or a kickoff outside the requested UTC day", async () => {
  const foreign = { ...game, away_team: { ...game.away_team, id: "other" } };
  const nextDay = { ...game, time_utc: "2026-12-17T00:00:00Z" };
  assert.deepEqual(await pitchFixtures(async () => ({ date, matches: [foreign, nextDay] }), date), []);
});

test("incomplete, mismatched or in-progress match data cannot publish a goal", async () => {
  assert.deepEqual(await finishedRecords(final, {...game,status:"started"}), []);
  await assert.rejects(finishedRecords(final, {...game, score_away: 5}));
  await assert.rejects(finishedRecords(async p => p.endsWith("events") ?
    {...events, events: goals.map(g => ({...g, is_own_goal: true}))} : players, game));
  await assert.rejects(finishedRecords(async p => p.endsWith("events") ? events : [], game));
  await assert.rejects(finishedRecords(async p => p.endsWith("events") ? events :
    [{ ...players[0], stats: [{key: "top_stats", stats: {Goals: stats.Goals, Minutes: stats.Minutes}}] }], game));
});

test("Ronaldo's two goals publish exactly once, with manual entries and the fallback feed protected", async () => {
  const calls: string[] = [];
  const pitchFetcher: PitchRequest = async path => {
    calls.push(path);
    if (path === "date/2026-12-16?status=all") return { date, matches: [game, game] };
    if (path === "date/2026-12-17?status=all") return {
      date: "2026-12-17", matches: [{ ...game, id: "m_different", time_utc: "2026-12-17T00:30:00Z" }],
    };
    return final(path);
  };
  const first = await runDailySync({ now, pitchFetcher });
  assert.equal(first.status, "success");
  assert.equal(first.lastRunDate, "2026-12-17");
  assert.equal((await runDailySync({ now: new Date("2026-12-17T23:59:59Z"), pitchFetcher })).skipped, true);
  assert.deepEqual(calls, ["date/2026-12-16?status=all", "matches/m_3aIT3x/events", "matches/m_3aIT3x/players"]);
  assert.equal((await runDailySync({ now: new Date("2026-12-18T08:00:00Z"), pitchFetcher })).skipped, false);
  assert.equal(calls.length, 4);
  assert.equal(calls[3], "date/2026-12-17?status=all");
  assert.equal(revision(), 1);
  const [record] = readRecords();
  assert.deepEqual([record.provider, record.goals, record.assists, record.minutes, record.penalties], ["pitchapi", 2, 0, 90, 0]);
  const backup = { ...record, id: "api:1603109:ronaldo", provider: "api-football" as const };
  assert.deepEqual(mergeDate([record], [], date), [record]);
  assert.deepEqual(mergeDate([record], [backup], date), [backup]);
  assert.throws(() => mergeDate([record], [{...backup, goals: 1}], date), /disagree/);
  const manual = {...record, locked: true, provider: "manual" as const};
  assert.deepEqual(mergeDate([manual], [backup], date), [manual]);
});

test("a failed daily check does not trigger another PitchAPI request on the same day", async () => {
  let calls = 0;
  const pitchFetcher = async () => { calls++; throw new Error("private provider error"); };
  const first = await runDailySync({ now, pitchFetcher });
  assert.equal(first.status, "failed");
  assert.doesNotMatch(first.message, /private provider/);
  assert.equal((await runDailySync({ now, pitchFetcher })).skipped, true);
  assert.equal(calls, 1);
  assert.equal(revision(), 0);
});

test("unfinished games and MLS games with no round stay out of the totals", async () => {
  const miami = { ...game, home_team: { id: "t_1rgPN4", name: "Inter Miami CF" }, league: { id: "l_0eg6C9", name: "MLS" } };
  const calls: string[] = [];
  const result = await runDailySync({ now, pitchFetcher: async path => {
    calls.push(path);
    return { date, matches: [{ ...game, status: "started" }, miami] };
  } });
  assert.equal(result.status, "partial");
  assert.match(result.message, /2 fixture/);
  assert.deepEqual(calls, ["date/2026-12-16?status=all"]);
  assert.equal(revision(), 0);
});

test("one daily PitchAPI check still fills a missing match during an API-Football outage", async () => {
  saveConnection({ key: "synthetic-key", messi: { player: 154, club: 9568, country: 26 }, ronaldo: { player: 874, club: 2939, country: 27 } });
  const result = await runDailySync({
    now, fetcher: async () => { throw new Error("Unavailable"); },
    pitchFetcher: async path => path.startsWith("date/") ? { date, matches: [game] } : final(path),
  });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.pendingDates, [date]);
  assert.equal(readRecords()[0]?.goals, 2);
  assert.equal(revision(), 1);
});
