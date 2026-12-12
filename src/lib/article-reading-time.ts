import type { Article } from "./article-types";
import { documentText } from "./blog/model";
import { articleWordCount } from "./blog/word-count";

/** Estimate the text actually displayed, not a manually entered duration. */
export function articleReadingMinutes(article: Article) {
  const text = [article.description, article.summary,
    article.body && documentText(article.body),
    ...article.sections.flatMap(section => [section.heading, section.text]),
    ...(article.tables ?? []).flatMap(table => [table.caption, ...table.columns, ...table.rows.flatMap(row => row.cells), table.note]),
  ].filter(Boolean).join(" ");
  return Math.max(1, Math.ceil(articleWordCount(text) / 200));
}
