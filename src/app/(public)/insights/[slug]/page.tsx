import { articleReadingMinutes } from "@/lib/article-reading-time";
import { PageContext } from "@/components/page-context";
import { playerEntity } from "@/lib/page-semantics";
import Link from "@/components/public-link";
import Image from "next/image";
import { ScoringCalculator } from "@/components/scoring-calculator";
import { PeakYearStudy } from "@/components/peak-year-study";
import { notFound } from "next/navigation";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { getPublishedArticles } from "@/lib/blog/server";
import { RichBody } from "@/components/blog/rich-body";
import { articleHeadings } from "@/lib/blog/headings";
import { sources } from "@/lib/data";
import { formatDate } from "@/lib/calendar";
import { jsonLd, pageMetadata, publisherOrganization, siteUrl } from "@/lib/site";
import { socialImagePath } from "@/lib/social-image";
import { RelatedReading } from "@/components/related-reading";
import { ComparisonChart } from "@/components/record-charts";
import { AwardChart } from "@/components/award-chart";
import { getPublishedData } from "@/lib/server-data";
import styles from "./article.module.css";
import { publisherConfiguration } from "@/lib/publisher-config";
import { articleComparisonLink } from "@/lib/content-discovery";

export function generateStaticParams() { return []; }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const article = (await getPublishedArticles()).find(article => article.slug === slug);
  if (!article) return {};
  const metadata = await pageMetadata(article.title, article.description, `/insights/${slug}`);
  const images = article.image ? [{ url: article.image.path, alt: article.image.alt }] : undefined;
  return { ...metadata, openGraph: { ...metadata.openGraph, type: "article", publishedTime: article.published ?? "2026-09-21", modifiedTime: article.updated ?? "2026-09-21", ...(images && { images }) }, twitter: { ...metadata.twitter, ...(images && { images }) } };
}
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = (await getPublishedArticles()).find(article => article.slug === slug);
  if (!article) notFound();
  const published = article.published ?? "2026-09-21";
  const updated = article.updated ?? published;
  const citations = [...article.sourceIds.map(id => ({ title: sources[id].title, url: sources[id].url })), ...(article.citations ?? [])];
  const articleUrl = `${siteUrl}/insights/${slug}`;
  const organization = publisherOrganization;
  const { editor } = publisherConfiguration(process.env);
  const chartMetric = ({ "why-assist-totals-differ": "assists", "totals-vs-scoring-rates": "goals-per-90", "what-counts-as-a-career-goal": "goals" } as Record<string, string>)[slug];
  const chartData = chartMetric ? await getPublishedData() : undefined;
  const openingTable = slug === "messi-ronaldo-penalty-records" && article.body?.content?.[0]?.type === "table";
  const recordLink = articleComparisonLink(slug);
  const contents = article.body
    ? articleHeadings(article.body).filter(heading => heading.level === 2)
    : [...article.sections.map((section, index) => ({ id: `section-${index}`, title: section.heading })), ...(article.tables ?? []).map((table, index) => ({ id: `table-${index}`, title: table.caption }))];
  return <article className="page-container inner-page article-page">
    <PageContext path={`/insights/${slug}`} title={article.title} description={article.description} players={article.players} mainEntityId="#article" breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/insights", name: "The reading room" }, { path: `/insights/${slug}`, name: article.title }]} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "Article", "@id": `${articleUrl}#article`, url: articleUrl, ...(article.players?.length && { about: article.players.map(id => playerEntity(id, siteUrl)) }), headline: article.title, description: article.description, datePublished: published, dateModified: updated, author: organization, publisher: organization, ...(editor && { editor: { "@type": "Person", "@id": `${siteUrl}/about#editor`, name: editor.name, url: `${siteUrl}/about#editor` } }), articleSection: article.category, mainEntityOfPage: { "@id": `${articleUrl}#webpage` }, image: new URL(article.image?.path ?? socialImagePath, siteUrl).href, inLanguage: "en", citation: citations.map(source => source.url) }) }}/>
    <div className="page-intro inner-intro" id="page-introduction"><div><span className="eyebrow">{article.category}</span><h1>{article.title}</h1><p>{article.description}</p></div></div>
    <div className="article-byline"><Link href="/about">The Rivalry</Link>{editor && <Link href="/about#editor">Editor: {editor.name}</Link>}<time dateTime={updated}>{formatDate(updated.slice(0, 10))}</time><span><BookOpen size={13}/>{`${articleReadingMinutes(article)} min read`}</span></div>
    {article.summary && <aside id="article-summary" className={styles.summary} aria-labelledby="article-answer"><h2 id="article-answer">At a glance</h2><p>{article.summary}</p></aside>}
    {recordLink && <p className={styles.tableNote} data-article-record-link><Link href={recordLink.path}>{recordLink.title} <ArrowUpRight size={14} aria-hidden="true"/></Link></p>}
    {slug === "messi-2012-vs-ronaldo-2013-goals" && <PeakYearStudy />}
    {openingTable && article.body && <div id="article-opening-table"><RichBody body={article.body} endIndex={1}/></div>}
    {article.image && <figure className={styles.hero}><div className={styles.heroFrame}><Image src={article.image.path} alt={article.image.alt} fill sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1280px) calc(100vw - 80px), 1200px" unoptimized={article.image.path.startsWith("/media/blog/")} />{/* CMS media is already compressed; retain its publication visibility checks. */}</div>{article.image.caption && <figcaption>{article.image.caption}</figcaption>}</figure>}
    {contents.length > 0 && <nav className={styles.contents} aria-label="In this article"><strong>In this article</strong><ul>{contents.map(heading => <li key={heading.id}><a href={`#${heading.id}`}>{heading.title}</a></li>)}</ul></nav>}
    <div className={`prose panel ${article.summary ? styles.body : ""}`}>{article.body && <RichBody body={article.body} startIndex={openingTable ? 1 : 0}/>} {article.sections.map((section, index) => <section key={section.heading}><h2 id={`section-${index}`}>{section.heading}</h2>{section.text.split(/\n\s*\n/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}{section.citations && <div className={styles.inlineSources}>{section.citations.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ArrowUpRight size={12} aria-hidden="true"/></a>)}</div>}</section>)}
      {citations.length > 0 && <div className="article-sources"><h2>Sources &amp; further reading</h2>{citations.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ArrowUpRight size={14}/></a>)}</div>}
    </div>
    {article.preset && <div id="scoring-calculator" className={styles.calculatorAnchor}><ScoringCalculator preset={article.preset}/></div>}
    {chartData && <ComparisonChart scope={chartData.scopes.career} metric={chartMetric}/>}
    {article.relatedSlugs && <AwardChart full/>}
    {article.tables?.map((table, index) => <section className={styles.tableSection} key={table.caption}><h2 id={`table-${index}`}>{table.caption}</h2><div className={styles.tableWrap} role="region" aria-labelledby={`table-${index}`} tabIndex={0}><table><caption className="sr-only">{table.caption}</caption><thead><tr>{table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th key={cellIndex} scope="row">{cell}{row.citations && <span className={styles.rowSources}>{row.citations.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ArrowUpRight size={12} aria-hidden="true"/></a>)}</span>}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>{table.note && <p className={styles.tableNote}>{table.note}</p>}</section>)}
    <Link href={article.preset ? "/scoring-calculator" : recordLink?.path ?? (article.relatedSlugs ? "/ballon-dor" : "/compare")} className="primary-button">{article.preset ? "Open the calculator" : recordLink?.title ?? (article.relatedSlugs ? "Messi vs Ronaldo: Ballon d’Or history" : "Compare the statistics ")}<ArrowUpRight size={16}/></Link>
    <RelatedReading path={`/insights/${slug}`} />
  </article>;
}
