import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPublishedData } from "../src/lib/published-data";
import { milestoneGames, normalizeMilestone, normalizeTimeline, quizQuestions, quizWinner, timelineRows } from "../src/lib/engagement";
import { toolPages, toolLinks, toolsUpdated } from "../src/lib/tools";
import { getPublicPages } from "../src/lib/public-pages";

const data = buildPublishedData();
test("poster creation is excluded from public tools and the shared page catalog", () => {
  assert.equal(Object.hasOwn(toolPages, "comparison-posters"), false);
  assert.ok(toolLinks.every(tool => tool.href !== "/comparison-posters"));
  assert.ok(getPublicPages(data.calendarYears, data.snapshotDate).every(page => page.path !== "/comparison-posters"));
});

test("quiz derives eight answers from published records, including ties and lower-is-better rates", () => {
  const questions = quizQuestions(data);
  assert.equal(questions.length, 8);
  assert.deepEqual(questions.map(q => quizWinner(q.values, q.lowerIsBetter)), ["ronaldo", "messi", "messi", "messi", "ronaldo", "messi", "ronaldo", "tie"]);
  assert.deepEqual(questions[7].values, { messi: 10, ronaldo: 10 });
  assert.equal(questions[2].lowerIsBetter, true);
  const edited = structuredClone(data);
  edited.scopes.career.metrics.find(m => m.id === "goals")!.values.messi = 1100;
  const changed = quizQuestions(edited)[0];
  assert.equal(quizWinner(changed.values), "messi", "answers must follow published corrections");
  for (const q of questions) assert.ok(q.explanation && q.href.startsWith("/"));
});
test("timeline totals reconcile with the career dataset and cumulative totals restart within the range", () => {
  for (const metric of ["goals", "assists", "contributions"]) {
    const state = normalizeTimeline(new URLSearchParams({ metric, cumulative: "1" }), data.calendarYears);
    const rows = timelineRows(data.calendarYears, state);
    for (const player of ["messi", "ronaldo"] as const) {
      const goals = data.scopes.career.goals[player];
      const assists = data.scopes.career.metrics.find(m => m.id === "assists")!.values[player];
      assert.equal(rows.at(-1)!.values[player], metric === "goals" ? goals : metric === "assists" ? assists : goals + assists);
    }
  }
  const state = normalizeTimeline(new URLSearchParams("from=2013&to=2012&cumulative=1"), data.calendarYears);
  assert.deepEqual(state, { from: 2012, to: 2013, metric: "goals", cumulative: true });
  const rows = timelineRows(data.calendarYears, state);
  assert.deepEqual(rows.map(r => r.values), [{ messi: 91, ronaldo: 63 }, { messi: 136, ronaldo: 132 }]);
  assert.deepEqual(rows[1].annual, { messi: 45, ronaldo: 69 });
  const single = timelineRows(data.calendarYears, { ...state, to: 2012 });
  assert.equal(single.length, 1);
  assert.deepEqual(single[0].values, rows[0].values);
  const invalid = normalizeTimeline(new URLSearchParams("from=NaN&to=9999&metric=bogus&cumulative=true"), data.calendarYears);
  assert.deepEqual(invalid, { from: 2002, to: 2026, metric: "goals", cumulative: false });
  assert.deepEqual(data, buildPublishedData(), "tool calculations must not mutate published data");
});
test("milestone scenarios handle zero pace, reached targets, whole appearances and floating point boundaries", () => {
  assert.equal(milestoneGames(979, 1000, 0.7), 30);
  assert.equal(milestoneGames(930, 1000, 0.8), 88);
  assert.equal(milestoneGames(979, 1000, 0.8), 27);
  assert.equal(milestoneGames(930, 900, 0), 0);
  assert.equal(milestoneGames(930, 1000, 0), null);
  for (const value of [NaN, Infinity, -1]) assert.equal(milestoneGames(930, 1000, value), null);
  assert.deepEqual(normalizeMilestone(new URLSearchParams("target=99999&messi=-3&ronaldo=0.735")), { target: 2000, messi: 0, ronaldo: 0.74 });
  assert.deepEqual(normalizeMilestone(new URLSearchParams("target=NaN&messi=Infinity&ronaldo=")), { target: 1000, messi: 0.8, ronaldo: 0.8 });
});
test("every tool has a dated canonical sitemap entry", () => {
  const pages = getPublicPages(data.calendarYears, data.snapshotDate);
  for (const slug of Object.keys(toolPages)) assert.equal(pages.find(p => p.path === `/${slug}`)?.updated, toolsUpdated);
});
