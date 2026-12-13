import { getArticleNavigation } from "@/lib/blog/server";
import Link from "@/components/public-link";
import { comparisonQuestions } from "@/lib/comparison-copy";
import type { PublishedData } from "@/lib/published-data";

export async function ComparisonQuestions({ slug, data }: { slug: string; data: PublishedData }) {
  const questions = comparisonQuestions(slug, data);
  if (!questions.length) return null;
  const articleSlugs = new Set((await getArticleNavigation()).map(article => article.slug));
  return <section className="prose panel" aria-label="Questions about these records" data-record-answers>
    {slug === "international" && <p><a href="https://www.messivsronaldo.app/international-stats/" target="_blank" rel="noreferrer">Messi vs Ronaldo App · International football</a>{" · "}<Link href="/updates">Published match updates</Link>{" · "}<Link href="/world-cup">World Cup</Link></p>}
    {questions.map(({ question, answer, href, link }, index) => <section key={question} id={`record-question-${index + 1}`}>
      <h2>{question}</h2><p>{answer}</p>{(!href.startsWith("/insights/") || articleSlugs.has(href.slice(10))) && <p><Link href={href}>{link}</Link></p>}
    </section>)}
  </section>;
}
