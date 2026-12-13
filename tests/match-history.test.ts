import assert from "node:assert/strict";
import test from "node:test";
import { buildPublishedData } from "../src/lib/published-data";
import { matchHistory, publishedMatches, sourcedMatches, matchSource } from "../src/lib/match-records";
import {
  defaultFilter, filterMatches, matchHash, opponentTotals, pointsAdded,
  raceProgress, readFilters, yearlyExamples,
} from "../src/lib/match-history";
import { reviewedMatches } from "../src/lib/reviewed-matches";
import { scopes, snapshotDate } from "../src/lib/data";

const rows = matchHistory(reviewedMatches);
const published = buildPublishedData(reviewedMatches);

test("every goal and appearance reconciles by player and calendar year, before and after the publication cutoff", () => {
  const fixtures = new Set<string>();
  for (const row of rows) {
    const identity = row.player + row.date;
    assert.ok(!fixtures.has(identity), identity);
    fixtures.add(identity);
    assert.equal(new Date(row.date).toISOString().slice(0,10), row.date);
    assert.ok(row.team !== row.opponent && row.stage);
    assert.ok(row.score && row.score.every(n => Number.isSafeInteger(n) && n >= 0));
    assert.ok(Number.isInteger(row.goals) && row.goals >= 0 && row.goals <= row.score[0]);
    assert.ok(!("ref" in row));
  }
  for (const row of sourcedMatches(reviewedMatches)) {
    const url = new URL(matchSource(row).href);
    assert.equal(url.protocol, "https:");
    assert.ok(!url.pathname.includes("undefined"));
  }
  for (const player of ["messi", "ronaldo"] as const) {
    const games = rows.filter(row => row.player === player);
    assert.equal(games.at(-1)?.career, games.at(-1)?.goals);
    assert.equal(games[0].career, published.scopes.career.goals[player]);
    assert.equal(games.find(row => row.date <= snapshotDate)?.career, scopes.career.goals[player]);
    for (const { year, career, international } of published.calendarYears) {
      const period = games.filter(row => row.date.startsWith(String(year)));
      const caps = period.filter(row => ["Portugal", "Argentina"].includes(row.team));
      for (const [matches, expected] of [[period, career], [caps, international]] as const) {
        assert.equal(matches.length, expected.appearances[player], `${year} ${player} appearances`);
        assert.equal(matches.reduce((sum, r) => sum + r.goals, 0), expected.goals[player], `${year} ${player} goals`);
      }
    }
  }
});

test("the archive keeps European competition boundaries, shootouts and opponent drilldowns distinct", () => {
  for (const [competition, totals] of [
    ["La Liga", [[520, 474], [292, 311]]],
    ["Champions League", [[163, 129], [183, 140]]],
  ] as const) {
    const matches = filterMatches(rows, { ...defaultFilter, competition });
    assert.deepEqual(["messi", "ronaldo"].map(player => {
      const games = matches.filter(row => row.player === player);
      return [games.length, games.reduce((sum, r) => sum + r.goals, 0)];
    }), totals);
  }
  const finals = filterMatches(rows, { ...defaultFilter, view: "knockout", competition: "Champions League", stage: "Final" });
  assert.equal(finals.length, 9);
  assert.deepEqual(finals.find(row => row.date === "2016-05-28")?.score, [1,1]);
  const teams = opponentTotals(filterMatches(rows, { ...defaultFilter, opponent: "Real Madrid", competition: "La Liga" }));
  assert.deepEqual(teams, [["Real Madrid", { messi: 18, ronaldo: null }]]);
  const argentina = filterMatches(rows, { ...defaultFilter, player: "messi", competition: "World Cup qualifying", view: "knockout" });
  assert.equal(argentina.length, 0);
  assert.ok(filterMatches(rows, { ...defaultFilter, opponent: "Atletico Madrid" }).length > 10);
  assert.deepEqual(filterMatches(rows, { ...defaultFilter, opponent: "PSG" }), rows.filter(row => row.opponent === "Paris Saint-Germain"));
  assert.equal(opponentTotals(filterMatches(rows, { ...defaultFilter, opponent: "Cadiz" })).length, 1);
});

test("goal-only points distinguish draws, wins and non-standard competitions", () => {
  const league = { stage: "League", competition: "La Liga", goals: 1 };
  assert.equal(pointsAdded({ ...league, score: [3,1] }), 0);
  assert.equal(pointsAdded({ ...league, score: [1,1] }), 1);
  assert.equal(pointsAdded({ ...league, score: [2,1] }), 2);
  assert.equal(pointsAdded({ ...league, score: [2,1], goals: 2 }), 3);
  assert.equal(pointsAdded({ ...league, score: null }), null);
  assert.equal(pointsAdded({ ...league, score: [2,1], stage: "Final" }), null);
  assert.equal(pointsAdded({ ...league, score: [2,1], stage: "Group", competition: "Leagues Cup" }), null);
});

test("the race follows deduped publications and drops stale evidence on correction", () => {
  const recent = publishedMatches([...reviewedMatches, reviewedMatches[0], { ...reviewedMatches[0], id: "old", date: snapshotDate }]);
  assert.equal(recent.length, reviewedMatches.length);
  const progress = raceProgress(recent, published.scopes.career.goals);
  for (const step of progress) {
    assert.equal(step.total, rows.find(row => row.player === step.player && row.date === step.date)?.career);
    assert.equal(step.remaining, Math.max(0,1000 - step.total));
  }
  const amended = { ...reviewedMatches[0], goals: 2, source: "https://example.org/review" };
  const [corrected] = publishedMatches([amended]);
  assert.equal(corrected.ref, amended.source);
  assert.equal(corrected.score, null);
  assert.equal(pointsAdded(corrected), null);
});

test("timeline selects actual matches and shared filters are validated", () => {
  assert.equal(yearlyExamples(rows)["2012"].messi?.opponent, "Bayer 04 Leverkusen");
  const filters = { ...defaultFilter, year: "2014", competition: "World Cup", view: "knockout", stage: "Final" } as const;
  assert.deepEqual(readFilters(matchHash(filters), ["World Cup"], ["2014"], "knockout"), filters);
  assert.deepEqual(readFilters("#view=constructor&year=broken&stage=Final", [], []), defaultFilter);
});
