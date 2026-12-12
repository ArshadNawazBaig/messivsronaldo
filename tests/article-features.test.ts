import assert from "node:assert/strict";
import test from "node:test";
import { articles } from "../src/lib/articles";
import { articleWordCount } from "../src/lib/blog/word-count";
import { seedDraft } from "../src/lib/blog/model";

const minimums = [300, 400, 500, 400, 300, 1];

test("every feature edition meets the requested prose and section lengths", () => {
  assert.equal(articles.length, 9);
  for (const article of articles) {
      const label = article.slug;
      assert.equal(article.sections.length, 6, label);

      const paragraphs = new Set<string>();
      const counts = article.sections.map((section, index) => {
        const text = section.text;
        assert.ok(text, `${label}: missing section ${index + 1}`);
        const count = articleWordCount(text);
        assert.ok(count >= minimums[index], `${label}: section ${index + 1} has ${count} words; needs ${minimums[index]}`);
        assert.ok(text.split(/\n\s*\n/).length >= 2, `${label}: paragraphs lost`);
        for (const paragraph of text.split(/\n\s*\n/)) {
          assert.ok(!paragraphs.has(paragraph), `${label}: repeated paragraph`);
          paragraphs.add(paragraph);
        }
        if (index === article.sections.length - 1) assert.match(text, /[?؟]\s*$/, `${label}: missing discussion question`);
        return count;
      });
      assert.ok(counts.reduce((sum, count) => sum + count, 0) >= 2000, `${label}: prose alone must exceed 2,000 words`);
    }
});


test("features have distinct paragraphs, discussion questions and primary references", () => {
  const paragraphs = new Set<string>();
  for (const article of articles) {
    const text = article.sections.map(section => section.text).join("\n\n");
    assert.doesNotMatch(text, /\b(delve|tapestry|testament|in conclusion|furthermore|dynamic landscape|it['’]s important to note|undeniably|ultimate debate)\b/i);
    assert.match(article.sections.at(-1)!.text, /\?$/);
    assert.ok((article.citations?.length ?? 0) >= 3);
    for (const paragraph of text.split(/\n\s*\n/)) {
      assert.ok(!paragraphs.has(paragraph), `${article.slug}: reused paragraph`);
      paragraphs.add(paragraph);
    }
  }
});

test("opening a feature in the CMS preserves paragraph boundaries", () => {
  const original = articles[0];
  const section = { ...original.sections[0], text: "First paragraph.\n\nSecond paragraph." };
  const draft = seedDraft({ ...original, sections: [section], tables: [] });
  assert.deepEqual(draft.body.content?.filter(node => node.type === "paragraph").map(node => node.content?.[0].text), ["First paragraph.", "Second paragraph."]);
});
