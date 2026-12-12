import assert from "node:assert/strict";
import { test } from "node:test";
import { pageSemantics, playerEntity } from "../src/lib/page-semantics";
import { glossarySchema, glossaryTerms } from "../src/lib/stat-glossary";
import { calendarYears, scopes, snapshotDate } from "../src/lib/data";
import { getPublicPages } from "../src/lib/public-pages";
import { articles } from "../src/lib/articles";
import { relatedContent } from "../src/lib/content-discovery";

const origin = "https://messivsronaldo17.com";

test("page, breadcrumb and player references form a consistent graph", () => {
  const url = new URL("/free-kicks", origin).href;
  const schema = pageSemantics({ path: "/free-kicks", title: "Free kicks", players: ["messi", "ronaldo"], mainEntityId: "#comparison-dataset", breadcrumbs: [{ path: "/", name: "Overview" }, { path: "/free-kicks", name: "Free kicks" }] }, origin);
  assert.equal(schema.page["@id"], `${url}#webpage`);
  assert.equal(schema.page.mainEntity?.["@id"], `${url}#comparison-dataset`);
  assert.equal(schema.page.breadcrumb?.["@id"], schema.breadcrumb?.["@id"]);
  assert.deepEqual(schema.breadcrumb?.itemListElement.map(item => item.position), [1, 2]);
  assert.equal(schema.breadcrumb?.itemListElement.at(-1)?.item, url);
  assert.equal(schema.page.about?.[0]["@id"], `${origin}/players/messi#person`);
  assert.equal(schema.page.about?.[0].url, new URL("/players/messi", origin).href);
  const profile = pageSemantics({ path: "/players/messi", title: "Lionel Messi", players: ["messi"], mainEntityId: playerEntity("messi", origin)["@id"], breadcrumbs: [] }, origin);
  assert.equal(profile.page.about?.length, 1);
  assert.equal(profile.page.mainEntity?.["@id"], `${origin}/players/messi#person`);
  assert.equal(profile.breadcrumb, undefined);
  const policy = pageSemantics({ path: "/privacy", title: "Privacy", breadcrumbs: [] }, origin);
  assert.equal(policy.page.about, undefined, "policies must not be described as player comparisons");
});

test("glossary schemas use the displayed definitions and link to real comparisons", () => {
  const paths = new Set(getPublicPages(calendarYears, snapshotDate).map(page => page.path));
  assert.ok(paths.has("/glossary"));
  assert.equal(new Set(glossaryTerms.map(term => term.id)).size, glossaryTerms.length);
  for (const term of glossaryTerms) {
    assert.ok(paths.has(term.href), term.href);
    assert.equal(term.definition, scopes.career.metrics.find(metric => metric.id === term.id)?.explanation);
  }
  const schema = glossarySchema(origin);
  assert.equal(schema.hasDefinedTerm.length, glossaryTerms.length);
  assert.equal(schema.mainEntityOfPage["@id"], `${new URL("/glossary", origin).href}#webpage`);
  for (const [index, term] of glossaryTerms.entries()) {
      assert.equal(schema.hasDefinedTerm[index].description, term.definition);
      assert.ok(schema.hasDefinedTerm[index].url.endsWith(`#${term.id}`));

    }
});

test("historical articles have relevant archive links and only declare their actual player subjects", () => {
  const links = relatedContent("/insights/messi-2012-vs-ronaldo-2013-goals", 12).map(item => item.path);
  assert.ok(links.includes("/seasons/2012"));
  assert.ok(links.includes("/seasons/2013"));
  assert.ok(relatedContent("/seasons/2012").some(item => item.path === "/insights/messi-2012-vs-ronaldo-2013-goals"));
  assert.ok(relatedContent("/seasons/2009").length > 0);
  assert.deepEqual(articles.find(article => article.slug === "why-assist-totals-differ")?.players, ["messi", "ronaldo"]);
  assert.equal(articles.find(article => article.slug === "kane-vs-mbappe-ballon-dor-2026-stats")?.players, undefined);
});
