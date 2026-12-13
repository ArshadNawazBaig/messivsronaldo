import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPublishedData } from "../src/lib/published-data";
import { comparisonRows, defaults, parseSelection, seasonPeriods, selectionHash, yearPeriods } from "../src/lib/season-comparison";

const years = yearPeriods(buildPublishedData().calendarYears, 2026);
test("share links restore different periods, ignoring invalid IDs and mixed scopes", () => {
  const selected = { ...defaults.year, messi: "2016", ronaldo: "2020", rate: true };
  assert.deepEqual(parseSelection(selectionHash(selected), years), selected);
  assert.deepEqual(parseSelection("#mode=year&messi=2016&ronaldo=2002-2003&per90=yes", years), { ...defaults.year, messi: "2016" });
  assert.deepEqual(parseSelection("#mode=unknown&messi=2026&ronaldo=__proto__", years), defaults.club);
  assert.equal(years.at(-1)?.incomplete, true);
  assert.equal(seasonPeriods.at(-1)?.aligned, true);
});
test("period comparisons take each player's own totals and minutes", () => {
  const a = years.find(row => row.id === "2012")!.stats;
  const b = years.find(row => row.id === "2013")!.stats;
  const totals = comparisonRows(a, b, false);
  assert.deepEqual(totals[0].values, { messi: 91, ronaldo: 69 });
  const rates = comparisonRows(a, b, true);
  assert.equal(rates[2].values.messi, (91 + a.assists.messi) * 90 / a.minutes.messi);
  assert.equal(rates[2].values.ronaldo, (69 + b.assists.ronaldo) * 90 / b.minutes.ronaldo);
  assert.deepEqual(rates.slice(3), totals.slice(3));
});
test("no minutes produces a missing rate while a zero count stays zero", () => {
  const { stats } = seasonPeriods[0];
  assert.equal(comparisonRows(stats, stats, true)[0].values.messi, null);
  assert.equal(comparisonRows(stats, stats, false)[0].values.messi, 0);
  assert.equal(comparisonRows({ ...stats, goals: { messi: 0, ronaldo: 0 } }, { ...stats, goals: { messi: 0, ronaldo: 0 } }, true)[0].values.ronaldo, 0);
});
