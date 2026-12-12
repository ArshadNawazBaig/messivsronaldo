import Link from "@/components/public-link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedArticles } from "@/lib/blog/server";
import { articleReadingMinutes } from "@/lib/article-reading-time";
export async function EditorialCards({ limit, calculatorsOnly = false }: { limit?: number; calculatorsOnly?: boolean } = {}) {

    const articles = await getPublishedArticles();
    const shown = calculatorsOnly ? articles.filter(article => article.preset) : articles;
    return <section className="editorial-section"><div className="section-title-row"><h2>Analysis &amp; explainers</h2><Link href="/insights" className="text-link">All articles <ArrowRight size={15}/></Link></div><div className="editorial-grid">{shown.slice(0, limit).map(article => <Link href={`/insights/${article.slug}`} className="editorial-card" key={article.slug}><div className="editorial-card-text"><span className="article-meta">{article.category}<span>{`${articleReadingMinutes(article)} min read`}</span></span><h3>{article.title}</h3><p>{article.description}</p><span className="article-read">Read article <ArrowUpRight size={15}/></span></div></Link>)}</div></section>;
}
