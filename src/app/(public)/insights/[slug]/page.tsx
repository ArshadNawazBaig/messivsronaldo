import { PageIntro } from "@/components/rivalry-hero";
import { articleReadingMinutes } from "@/lib/article-reading-time";
import { PageContext } from "@/components/page-context";
import { playerEntity } from "@/lib/page-semantics";
import Link from "@/components/public-link";
import { AppImage } from "@/components/app-image";
import { ScoringCalculator } from "@/components/scoring-calculator";
import { PeakYearStudy } from "@/components/peak-year-study";
import { notFound } from "next/navigation";
import { BookOpen } from "lucide-react";
import { getPublishedArticles } from "@/lib/blog/server";
import { RichBody } from "@/components/blog/rich-body";
import { ArticleShare } from "@/components/blog/article-share";
import { ArticleTags } from "@/components/blog/article-tags";
import { articleHeadings } from "@/lib/blog/headings";
import { jsonLd, missingPageMetadata, pageMetadata, publisherOrganization, siteUrl } from "@/lib/site";
import { socialImagePath } from "@/lib/social-image";
import { RelatedReading } from "@/components/related-reading";
import { ComparisonChart } from "@/components/record-charts";
import { AwardChart } from "@/components/award-chart";
import { getPublishedData } from "@/lib/server-data";
import styles from "./article.module.css";
import { articleComparisonLink } from "@/lib/content-discovery";

export function generateStaticParams() { return []; }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const article = (await getPublishedArticles()).find(article => article.slug === slug);
  if (!article) return missingPageMetadata;
  const metadata = await pageMetadata(article.title, article.description, `/insights/${slug}`);
  const images = article.image ? [{ url: article.image.path, alt: article.image.alt }] : undefined;
  const tags = article.tags?.length ? [...article.tags] : undefined;
  return { ...metadata, keywords: tags, openGraph: { ...metadata.openGraph, type: "article", tags, publishedTime: article.published ?? "2026-09-21", modifiedTime: article.updated ?? "2026-09-21", ...(images && { images }) }, twitter: { ...metadata.twitter, ...(images && { images }) } };
}
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = (await getPublishedArticles()).find(article => article.slug === slug);
  if (!article) notFound();
  const published = article.published ?? "2026-09-21";
  const updated = article.updated ?? published;
  const articleUrl = `${siteUrl}/insights/${slug}`;
  const socialImage = new URL(article.image?.path ?? socialImagePath, siteUrl).href;
  const organization = publisherOrganization;
  const chartMetric = ({ "why-assist-totals-differ": "assists", "totals-vs-scoring-rates": "goals-per-90", "what-counts-as-a-career-goal": "goals" } as Record<string, string>)[slug];
  const chartData = chartMetric ? await getPublishedData() : undefined;
  const openingTable = slug === "messi-ronaldo-penalty-records" && article.body?.content?.[0]?.type === "table";
  const recordLink = articleComparisonLink(slug);
  const contents = article.body
    ? articleHeadings(article.body).filter(heading => heading.level === 2)
    : [...article.sections.map((section, index) => ({ id: `section-${index}`, title: section.heading })), ...(article.tables ?? []).map((table, index) => ({ id: `table-${index}`, title: table.caption }))];
  return <article className="page-container inner-page article-page">
    <PageContext path={`/insights/${slug}`} title={article.title} description={article.description} players={article.players} mainEntityId="#article" breadcrumbs={[{ path: "/", name: "Overview" }, { path: "/insights", name: "The reading room" }, { path: `/insights/${slug}`, name: article.title }]} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "Article", "@id": `${articleUrl}#article`, url: articleUrl, ...(article.players?.length && { about: article.players.map(id => playerEntity(id, siteUrl)) }), headline: article.title, description: article.description, datePublished: published, dateModified: updated, author: organization, publisher: organization, articleSection: article.category, keywords: article.tags?.length ? article.tags : undefined, mainEntityOfPage: { "@id": `${articleUrl}#webpage` }, image: socialImage, inLanguage: "en" }) }}/>
    <PageIntro heading={article.title}><p>{article.description}</p></PageIntro>
    <div className="article-byline">
      <Link href="/about">The Rivalry</Link>
      <span><BookOpen size={13}/>{`${articleReadingMinutes(article)} min read`}</span>
      <ArticleShare title={article.title} url={articleUrl} media={socialImage} cover={article.image?.path} />
    </div>
    <div className={styles.reading}>
      <div className={styles.intro}>
        {article.summary && (
          <aside id="article-summary" className={styles.summary} aria-labelledby="article-answer">
            <h2 id="article-answer">At a glance</h2>
            <p>{article.summary}</p>
          </aside>
        )}
        {recordLink && <p className={styles.tableNote} data-article-record-link><Link href={recordLink.path}>{recordLink.title}</Link></p>}
        {slug === "messi-2012-vs-ronaldo-2013-goals" && <PeakYearStudy />}
        {openingTable && article.body && <div id="article-opening-table"><RichBody internalLinksOnly body={article.body} endIndex={1}/></div>}
        {article.image && (
          <figure className={styles.hero}>
            <div className={styles.heroFrame}>
              <AppImage
                src={article.image.path}
                fallback="pitch"
                alt={article.image.alt}
                fill
                sizes={contents.length
                  ? "(max-width: 760px) calc(100vw - 22px), (max-width: 1008px) calc(72vw - 59px), 668px"
                  : "(max-width: 808px) calc(100vw - 22px), 760px"}
                referrerPolicy="no-referrer"
              />
            </div>
            {article.image.caption && <figcaption>{article.image.caption}</figcaption>}
          </figure>
        )}
      </div>
      {contents.length > 0 && (
        <nav className={styles.contents} aria-label="In this article">
          <h2>In this article</h2>
          <ul>
            {contents.map(heading => <li key={heading.id}><a href={`#${heading.id}`}>{heading.title}</a></li>)}
          </ul>
        </nav>
      )}
      <div className={`prose panel ${styles.body}`}>
        {article.body && <RichBody internalLinksOnly body={article.body} startIndex={openingTable ? 1 : 0}/>}
        {article.sections.map((section, index) => (
          <section key={section.heading}>
            <h2 id={`section-${index}`}>{section.heading}</h2>
            {section.text.split(/\n\s*\n/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
          </section>
        ))}
      </div>
    </div>
    {article.preset && <div id="scoring-calculator" className={styles.calculatorAnchor}><ScoringCalculator preset={article.preset}/></div>}
    {chartData && <ComparisonChart scope={chartData.scopes.career} metric={chartMetric}/>}
    {article.relatedSlugs && <AwardChart full/>}
    {article.tables?.map((table, index) => <section className={styles.tableSection} key={table.caption}><h2 id={`table-${index}`}>{table.caption}</h2><div className={styles.tableWrap} role="region" aria-labelledby={`table-${index}`} tabIndex={0}><table><caption className="sr-only">{table.caption}</caption><thead><tr>{table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th key={cellIndex} scope="row">{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>{table.note && <p className={styles.tableNote}>{table.note}</p>}</section>)}
    <ArticleTags tags={article.tags} />
    <Link href={article.preset ? "/scoring-calculator" : recordLink?.path ?? (article.relatedSlugs ? "/ballon-dor" : "/compare")} className="primary-button">{article.preset ? "Open the calculator" : recordLink?.title ?? (article.relatedSlugs ? "Messi vs Ronaldo: Ballon d’Or history" : "Compare the statistics")}</Link>
    <RelatedReading path={`/insights/${slug}`} />
  </article>;
}
