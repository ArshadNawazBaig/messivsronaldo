import { getArticleNavigation, getPublishedArticles } from "@/lib/blog/server";
import { ArrowUpRight } from "lucide-react";
import Link from "./public-link";
import { relatedContent } from "@/lib/content-discovery";
import styles from "./discovery.module.css";
import { homeTitle } from "@/lib/home-content";

export async function RelatedReading({ path }: { path: string }) {
  // Only article pages use the editor's relatedSlugs from the article itself.
  const entries = await (path.startsWith("/insights/") ? getPublishedArticles() : getArticleNavigation());
  const items = relatedContent(path, 4, entries);
  if (!items.length) return null;
  return <section className={styles.related} aria-labelledby="related-reading-title" data-related-reading>
    <div className={styles.heading}><h2 id="related-reading-title">Keep exploring</h2><span>Comparisons and reading on this topic</span></div>
    <div className={styles.relatedGrid}>{items.map(item => <Link key={item.path} href={item.path}><span>{item.kind === "article" ? "Analysis & explainers" : "Comparisons"}</span><h3>{item.title}</h3><ArrowUpRight size={20} aria-hidden="true"/></Link>)}</div>
    <p><Link href="/">{homeTitle}</Link></p>
  </section>;
}
