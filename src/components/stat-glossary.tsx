import { getPublishedArticles } from "@/lib/blog/server";
import Link from "@/components/public-link";
import { glossarySchema, glossaryTerms } from "@/lib/stat-glossary";
import { jsonLd, siteUrl } from "@/lib/site";
import styles from "./semantics.module.css";

export async function StatGlossary() {
  const articleAvailable = (await getPublishedArticles()).some(article => article.slug === "why-assist-totals-differ");
  return <div className={styles.glossary} data-stat-glossary>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(glossarySchema(siteUrl)) }} />
    <nav className={styles.termIndex} aria-label="Jump to a statistic">
      <ul>{glossaryTerms.map(term => <li key={term.id}><a href={`#${term.id}`}>{term.label}</a></li>)}</ul>
    </nav>
    {(["overview", "scoring"] as const).map(group => <section key={group} aria-labelledby={`terms-${group}`}>
      <h2 id={`terms-${group}`}>{group === "overview" ? "Overview" : "Goal types & set pieces"}</h2>
      <dl>{glossaryTerms.filter(term => term.group === group).map(term => <div id={term.id} className={styles.term} key={term.id}>
        <dt>{term.label}</dt>
        <dd><p>{term.definition}</p><Link href={term.href}>{`Compare ${term.label}`}<span aria-hidden="true"> →</span></Link></dd>
      </div>)}</dl>
    </section>)}
    <aside className={styles.countingRules}><h2>Sources &amp; counting rules</h2><p>Statistics cover the stated period; overlapping categories should not be added together.</p><Link href="/methodology">Sources &amp; methodology</Link>{articleAvailable && <Link href="/insights/why-assist-totals-differ">Why totals can differ </Link>}</aside>
  </div>;
}
