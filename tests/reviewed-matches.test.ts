import assert from "node:assert/strict";
import test from "node:test";
import { clubSeasons } from "../src/lib/club-seasons";
import { snapshotDate } from "../src/lib/data";
import { bodyFields, locationFields, matchScoring } from "../src/lib/match-scoring";
import { buildPublishedData } from "../src/lib/published-data";
import { reviewedMatches, withReviewedMatches } from "../src/lib/reviewed-matches";

const snapshot = withReviewedMatches({ records: [], revision: 0, publishedAt: null });
const data = buildPublishedData(snapshot.records, snapshot.revision, snapshot.publishedAt);

test("the December release reconciles career, club, country and calendar totals", () => {
  assert.equal(data.snapshotDate, "2026-12-12");
  assert.equal(data.lastUpdatedAt.slice(0, 10), "2026-12-13");
  assert.equal(new Set(reviewedMatches.map(r => r.id)).size, reviewedMatches.length);
  for (const match of reviewedMatches) {
    assert.ok(match.date > snapshotDate);
    const breakdown = matchScoring(match);
    assert.ok(breakdown.penaltyAttempts !== undefined);
    for (const fields of [locationFields, bodyFields]) {
      assert.equal(fields.reduce((sum, key) => sum + breakdown[key]!, 0), match.goals, match.id);
    }
  }
  const { career, club, international } = data.scopes;
  const expected = {
    goals: { messi: 937, ronaldo: 989 }, assists: { messi: 428, ronaldo: 262 },
    appearances: { messi: 1187, ronaldo: 1349 }, minutes: { messi: 97681, ronaldo: 110339 },
  };
  for (const field of ["goals", "assists", "appearances", "minutes"] as const) {
    const pair = (scope: typeof career) => scope.metrics.find(m => m.id === field)!.values;
    assert.deepEqual(pair(career), expected[field]);
    for (const player of ["messi", "ronaldo"] as const) {
      const total = data.calendarYears.reduce((sum, year) => sum + year.career[field][player], 0);
      assert.equal(total, pair(career)[player]);
      assert.equal(pair(club)[player] + pair(international)[player], total);
    }
  }
  assert.deepEqual(data.scopes["2026"].goals, { messi: 41, ronaldo: 32 });
  for (const metric of career.metrics) assert.doesNotMatch(metric.coverage ?? "", /partial/i);
  const updates = clubSeasons.at(-1)!.updates!;
  assert.deepEqual(new Set(updates.recordIds), new Set(reviewedMatches
    .filter(match => match.date > updates.baselineThrough && ["league", "club-cup"].includes(match.category))
    .map(match => match.id)));
});

test("provider reimports fill missing classifications once, including Miami UTC dates", () => {
  const fixture = reviewedMatches.find(record => record.date === "2026-11-27")!;
  const imported = { ...fixture, date: "2026-11-28", id: "api:columbus", provider: "api-football" as const };
  delete imported.penaltyAttempts;
  const merged = withReviewedMatches({ ...snapshot, records: [imported] });
  assert.equal(merged.records.length, reviewedMatches.length);
  assert.equal(merged.records.find(record => record.id === imported.id)?.penaltyAttempts, 0);
  assert.deepEqual(buildPublishedData(merged.records).scopes, data.scopes);
});

test("manual corrections take precedence and later publications retain their date", () => {
  const match = reviewedMatches.at(-1)!;
  const correction = { ...match, id: "manual:correction", goals: 2, rightFoot: 2, insideBox: 2 };
  const publishedAt = "2026-12-14T01:23:45.000Z";
  const merged = withReviewedMatches({ records: [correction], revision: 1, publishedAt });
  assert.equal(merged.publishedAt, publishedAt);
  assert.equal(merged.records.length, reviewedMatches.length);
  assert.equal(buildPublishedData(merged.records).scopes.career.goals.ronaldo, 990);
});
