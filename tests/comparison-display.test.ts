import test from "node:test";
import assert from "node:assert/strict";
import {
  comparisonInsight,
  comparisonMetrics,
  coverageLabel,
  formatStat,
} from "../src/lib/comparison-display";
import { scopes, snapshotDate } from "../src/lib/data";

const { career } = scopes;

test("coverage labels flag missing records without repeating update dates", () => {
  assert.equal(coverageLabel(), undefined);
  assert.equal(coverageLabel("Updated 12 October 2026"), undefined);
  assert.equal(coverageLabel("Through 21 September 2026"), "Earlier records only");
  assert.equal(coverageLabel("Verified records to 6 October 2026 · partial coverage"), "Partial coverage");
});

test("rates normalize counts once and leave the totals intact", () => {
  const totals = structuredClone(career.metrics);
  for (const mode of ["per-game", "per-90"] as const) {
    const rates = comparisonMetrics(career, mode, snapshotDate);
    for (const id of ["goals", "assists", "contributions", "hatTricks", "non-penalty-goals"]) {
      const metric = rates.find((row) => row.id === id)!;
      const original = totals.find((row) => row.id === id)!;
      for (const player of ["messi", "ronaldo"] as const) {
        const count = original.values[player];
        assert.equal(
          metric.values[player],
          mode === "per-game" ? count / career.appearances[player] : (count * 90) / career.minutes[player]
        );
      }
      assert.equal(metric.decimals, 2);
    }
    for (const id of ["minutes", "appearances", "goals-per-game", "penalty-conversion", "minutes-per-goal"]) {
      assert.ok(!rates.some((row) => row.id === id));
    }
  }
  assert.deepEqual(comparisonMetrics(career, "total", snapshotDate), totals);
});

test("incomplete or older breakdowns do not inherit full-career denominators or change the headline", () => {
  const scope = structuredClone(career);
  const goals = scope.metrics.find((row) => row.id === "non-penalty-goals")!;
  scope.goals = { messi: 88, ronaldo: 90 };
  goals.values = { messi: 81, ronaldo: 80 };
  assert.match(
    comparisonInsight(scope, "total", snapshotDate),
    /Ronaldo leads by 2 goals\. Excluding penalties, Messi leads by 1\./
  );
  for (const partial of [false, true]) {
    goals.updatedThrough = partial ? snapshotDate : "2025-01-01";
    goals.coverage = partial ? "Verified records · partial coverage" : undefined;
    assert.doesNotMatch(comparisonInsight(scope, "total", snapshotDate), /Excluding penalties/);
    assert.ok(!comparisonMetrics(scope, "per-90", snapshotDate).some((row) => row.id === goals.id));
    assert.ok(comparisonMetrics(scope, "total", snapshotDate).includes(goals));
  }
});

test("draws, missing minutes and unknown values have explicit displays", () => {
  const tied = { ...career, goals: { messi: 10, ronaldo: 10 }, minutes: { messi: 0, ronaldo: 900 } };
  assert.match(comparisonInsight(tied, "total", snapshotDate), /Both have scored 10 goals/);
  assert.deepEqual(comparisonMetrics(tied, "per-90", snapshotDate), []);
  assert.equal(formatStat(null), "—");
  assert.equal(formatStat(0, 2), "0.00");
  assert.equal(formatStat(1234), "1,234");
});
