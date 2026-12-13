import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { buildPublishedData } from "../src/lib/published-data";
import { packStats, unpackStats } from "../src/lib/stats-payload";
import { matchHistory } from "../src/lib/match-records";
import { packMatches, unpackMatches } from "../src/lib/match-payload";
import { reviewedMatches } from "../src/lib/reviewed-matches";

test("the shared stats payload preserves every published value and the shape of partial years", () => {
  const future = { ...reviewedMatches[0], id: "test:new-year", date: "2027-01-07" };
  for (const records of [[], reviewedMatches, [...reviewedMatches, future]]) {
    const published = buildPublishedData(records, 3, "2027-01-08T12:00:00.000Z");
    const json = JSON.stringify(packStats(published));
    assert.deepEqual(unpackStats(JSON.parse(json)), published);
    assert.ok(json.length < JSON.stringify(published).length / 2);
    assert.ok(gzipSync(json).length < gzipSync(JSON.stringify(published)).length);
  }
});

test("the compact match archive preserves order, totals, scores and corrections without verification URLs", () => {
  const correction = { ...reviewedMatches[0], opponent: "Other club", source: "https://example.com/private" };
  for (const records of [reviewedMatches, [correction]]) {
    const matches = matchHistory(records);
    const json = JSON.stringify(packMatches(matches));
    assert.doesNotMatch(json, /https?:\/\/|"ref":/);
    assert.deepEqual(unpackMatches(JSON.parse(json)), matches);
    assert.ok(json.length < JSON.stringify(matches).length / 2);
    assert.ok(gzipSync(json).length < gzipSync(JSON.stringify(matches)).length);
  }
});
