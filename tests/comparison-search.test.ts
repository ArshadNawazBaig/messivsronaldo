import { discoveryUpdated } from "../src/lib/content-discovery";
import assert from "node:assert/strict";
import { test } from "node:test";
import { comparisonFocus } from "../src/lib/comparison-focus";
import { comparisonDescription, comparisonIntro, comparisonQuestions } from "../src/lib/comparison-copy";
import { contentPages } from "../src/lib/content-pages";
import { buildPublishedData } from "../src/lib/published-data";
import { getPublicPages } from "../src/lib/public-pages";
import { comparisonDataset } from "../src/lib/comparison-schema";
import { buildRecordAnswers } from "../src/lib/record-answers";
import type { MatchRecord } from "../src/lib/admin/model";

const match: MatchRecord = { id: "manual:seo-test", player: "messi", date: "2026-09-24", team: "Inter Miami", opponent: "Synthetic opponent", competition: "Synthetic league", category: "league", goals: 2, assists: 1, appearances: 1, minutes: 90, headToHead: false, source: "https://example.com/test", provider: "manual", note: "Synthetic test fixture", locked: true };


test("verified free kicks agree across featured cards, search copy, answers and structured data",()=>{
  const data=buildPublishedData([{...match,freeKicks:1}],1);
  const focus=comparisonFocus(data.scopes.career,"freeKicks",data.baselineDate,data.snapshotDate);
  assert.equal(focus.values.messi,76);
  assert.equal(focus.date,match.date);
  assert.match(comparisonIntro("free-kicks", data)!,/Messi 76/);
  assert.doesNotMatch(comparisonQuestions("free-kicks", data)[1].answer, /24 September 2026/);
  assert.match(comparisonIntro("free-kicks", data, undefined, "metadata")!, /24 September 2026/);
  const answer=buildRecordAnswers(data).find(a=>a.id==="free-kicks")!;
  assert.match(answer.answer,/Messi 76/);
  assert.equal(answer.date,match.date);
  const dataset=comparisonDataset(data, "career", "/free-kicks", "https://example.com", true);
  assert.equal(dataset.dateModified,match.date);
  assert.equal(dataset.variableMeasured.find(v=>v.name==="Lionel Messi · Direct free-kick goals")!.value,76);
  assert.ok(dataset.citation.includes("https://example.com/updates"));
  assert.match(dataset.variableMeasured.find(v=>v.name==="Lionel Messi · Penalty goals")!.description,/21 September 2026/);
});

test("metadata keeps separate coverage dates while the visible copy omits them", () => {
  const before = buildPublishedData();
  const after = buildPublishedData([match], 1);
  const focus = comparisonFocus(after.scopes.career, "freeKicks", after.baselineDate, after.snapshotDate);
  assert.deepEqual(focus.values, { messi: 75, ronaldo: 65 });
  assert.equal(focus.date, "2026-09-21");
  assert.match(focus.period, /21 September 2026/);
  assert.doesNotMatch(comparisonIntro("free-kicks", after)!, /24 September|2026-09-24|932/);
  assert.equal(comparisonIntro("free-kicks", before), comparisonIntro("free-kicks", after));
  assert.match(comparisonIntro("goals", after)!, /932/);
  assert.doesNotMatch(comparisonIntro("goals", after)!, /Updated/);
  assert.match(comparisonIntro("goals", after, undefined, "metadata")!, /Updated 24 September 2026/);
  assert.match(comparisonIntro("free-kicks", after, undefined, "metadata")!, /21 September 2026/);
  assert.equal(comparisonFocus(after.scopes.career, "assists", after.baselineDate, after.snapshotDate).values.messi, 425);
  assert.equal(comparisonFocus(after.scopes.career, "assists", after.baselineDate, after.snapshotDate).date, "2026-09-24");
});

test("missing breakdowns stay unavailable while genuine zeros remain zero", () => {
  const data = buildPublishedData();
  const scope = structuredClone(data.scopes.career);
  scope.metrics = scope.metrics.filter(metric => metric.id !== "freeKicks");
  assert.deepEqual(comparisonFocus(scope, "freeKicks", data.baselineDate, data.snapshotDate).values, { messi: null, ronaldo: null });
  scope.metrics.push({ ...data.scopes.career.metrics.find(metric => metric.id === "freeKicks")!, values: { messi: 0, ronaldo: 0 } });
  assert.deepEqual(comparisonFocus(scope, "freeKicks", data.baselineDate, data.snapshotDate).values, { messi: 0, ronaldo: 0 });
});

test("international assist answers follow national-team records without inheriting club-only updates", () => {
  const before = buildPublishedData();
  const clubOnly = buildPublishedData([match], 1);
  assert.equal(comparisonIntro("international", before), comparisonIntro("international", clubOnly));
  const internationalMatch = { ...match, player: "ronaldo" as const, category: "international" as const, assists: 2 };
  const after = buildPublishedData([internationalMatch], 2);
  assert.match(comparisonQuestions("international", after)[0].answer, /39 international assists/);
  assert.doesNotMatch(comparisonQuestions("international", after)[0].answer, /24 September 2026/);
  const answer = buildRecordAnswers(after).find(row => row.id === "international-assists")!;
  assert.match(answer.answer, /Ronaldo 39/);
  assert.equal(answer.date, match.date);
  const intro = comparisonIntro("international", after)!;
  assert.doesNotMatch(intro, /\{\d+\}/);
});


test("calendar-year answers keep annual goals distinct from career totals after a published match", () => {
  const data = buildPublishedData([match], 1);
  const year = data.scopes["2026"];
  const intro = comparisonIntro("2026", data)!;
  assert.ok(intro.includes(`Messi ${year.goals.messi}, Ronaldo ${year.goals.ronaldo}`));
  assert.doesNotMatch(intro, /Updated/);
  assert.match(comparisonIntro("2026", data, undefined, "metadata")!, /Updated 24 September 2026/);
  const questions = comparisonQuestions("2026", data);
  assert.ok(questions[0].answer.includes(`Messi has ${year.goals.messi} goals`));
  assert.ok(questions[1].answer.includes(`Messi ${data.scopes.career.goals.messi} goals`));
  assert.equal(questions[1].href, "/goals");
  assert.ok(comparisonQuestions("goals", data).some(question => question.href === "/2026"));
});

test("sitemap records the content revision separately from the statistic cutoff", () => {
  const data = buildPublishedData();
  const pages = getPublicPages(data.calendarYears, data.snapshotDate);
  assert.equal(pages.find(page => page.path === "/2026")!.updated, "2026-10-26");
  for (const slug of ["goals", "compare", "records", "la-liga", "methodology"]) assert.equal(pages.find(page => page.path === `/${slug}`)!.updated, "2026-12-13");
  for (const slug of ["free-kicks", "honours"]) assert.equal(pages.find(page => page.path === `/${slug}`)!.updated, discoveryUpdated);
  assert.equal(data.snapshotDate, "2026-09-21");
  assert.equal(getPublicPages(data.calendarYears, "2026-10-07").find(page => page.path === "/goals")!.updated, "2026-12-13");
  assert.equal(getPublicPages(data.calendarYears, "2026-12-14").find(page => page.path === "/goals")!.updated, "2026-12-14");
});

test("published matches preserve distinct page descriptions and goal-type cutoffs", () => {
  const data = buildPublishedData([match], 1);
  const slugs = ["assists", "compare", "records", "penalties", "hat-tricks", "champions-league"];
  const descriptions = slugs.map(slug => comparisonDescription(contentPages[slug], data));
  assert.equal(new Set(descriptions).size, slugs.length, "en");
  slugs.forEach((slug, index) => assert.ok(descriptions[index].startsWith(contentPages[slug].description), `en: ${slug}`));
  assert.ok(descriptions[0].includes(match.date));
  assert.ok(descriptions[3].includes(data.baselineDate), "unclassified penalties retain their own cutoff");
  assert.ok(descriptions[5].includes(data.baselineDate), "a club match does not refresh Champions League records");
  const updated = buildPublishedData([{ ...match, penalties: 1, penaltyAttempts: 1 }], 1);
  assert.ok(comparisonDescription(contentPages.penalties, updated).includes(match.date));
});
