import { EditorialResponsibility } from "@/components/editorial-responsibility";
import { PhotographyCredits } from "@/components/photography-credits";
import { getPublishedArticles } from "@/lib/blog/server";
import { PageContext } from "@/components/page-context";
import { StatGlossary } from "@/components/stat-glossary";
import { getPublishedData } from "@/lib/server-data";
import Link from "@/components/public-link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ShieldCheck } from "lucide-react";
import { ClubBreakdown, TeamHonours, CurrentHighlights, teamTrophyTotals } from "@/components/expanded-details";
import { Comparison } from "@/components/comparison";
import { PlayerMatchup } from "@/components/player-matchup";
import { AwardChart } from "@/components/award-chart";
import { AwardComparison, HonoursNavigation } from "@/components/award-comparison";
import { isAwardSlug } from "@/lib/awards";
import { CorrectionForm } from "@/components/correction-form";
import { players, scopeIds, sources } from "@/lib/data";
import { jsonLd, pageMetadata, siteUrl } from "@/lib/site";
import { contentPages as pages } from "@/lib/content-pages";
import { policies } from "@/lib/policies";
import { PolicyContent } from "@/components/policy-content";
import { ScoringCalculator } from "@/components/scoring-calculator";
import { EditorialCards } from "@/components/editorial";
import { FootballQuiz } from "@/components/football-quiz";
import { FanVote } from "@/components/fan-vote";
import { CareerTimeline } from "@/components/career-timeline";
import { MilestonePlanner } from "@/components/milestone-planner";
import { ToolCards, ToolNavigation } from "@/components/tool-cards";
import { toolPages } from "@/lib/tools";
import { comparisonDescription, comparisonIntro } from "@/lib/comparison-copy";
import { ComparisonQuestions } from "@/components/comparison-questions";
import { RecordAnswers } from "@/components/record-answers";
import { buildRecordAnswers } from "@/lib/record-answers";
import { RelatedReading } from "@/components/related-reading";
import { comparisonDataset } from "@/lib/comparison-schema";
import { SocialLinks } from "@/components/social-links";
async function getPage(slug: string) {
    const page = Object.hasOwn(pages, slug) ? pages[slug] : undefined;
    if (!page)
        return undefined;
    const data = await getPublishedData();

    const introduction = comparisonIntro(slug, data, teamTrophyTotals);
    if (introduction) return { ...page, description: introduction };
    return { ...page, description: comparisonDescription(page, data) };
}
export function generateStaticParams() { return []; }
export async function generateMetadata({ params }: {
    params: Promise<{
        slug: string;
    }>;
}) {
    const { slug } = await params;
    const page = await getPage(slug);
    if (!page)
        return {};
    return pageMetadata(page.title, page.description, `/${slug}`);
}
export default async function ContentPage({ params }: {
    params: Promise<{
        slug: string;
    }>;
}) {
    const liveData = await getPublishedData();
    const articles = await getPublishedArticles();
    const careerAssists = liveData.scopes.career.metrics.find(m => m.id === "assists")!.values;
    const { slug } = await params;
    const page = await getPage(slug);
    if (!page)
        notFound();
    const heading = page.scope || isAwardSlug(slug) || slug === "answers" ? page.title : page.heading;
    const parent = isAwardSlug(slug) ? { path: "/honours", name: "Trophies & awards" }
      : Object.hasOwn(toolPages, slug) && slug !== "tools" || slug === "scoring-calculator" ? { path: "/tools", name: "Tools & games" }
      : slug === "glossary" ? { path: "/methodology", name: "Sources & methodology" } : undefined;
    return <div className="page-container inner-page">
    <PageContext path={`/${slug}`} title={page.title} description={page.description}
      kind={slug === "about" ? "AboutPage" : slug === "contact" ? "ContactPage" : slug === "tools" ? "CollectionPage" : "WebPage"}
      players={page.scope || slug === "honours" || isAwardSlug(slug) || slug === "answers" ? ["messi", "ronaldo"] : undefined}
      mainEntityId={page.scope ? "#comparison-dataset" : slug === "glossary" ? "#terms" : undefined}
      breadcrumbs={[{ path: "/", name: "Overview" }, ...(parent ? [parent] : []), { path: `/${slug}`, name: page.heading }]} />
    <div className="page-intro inner-intro" id="page-introduction"><div><span className="eyebrow"><span className="tiny-dot"/>{page.eyebrow}</span><h1>{heading}</h1><p>{page.description}</p></div></div>
    {slug === "glossary" && <StatGlossary />}
    {slug === "answers" && <RecordAnswers answers={buildRecordAnswers(liveData)} />}
    {page.scope && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(comparisonDataset(liveData, page.scope, `/${slug}`, siteUrl, page.scoring)) }}/>}
    {slug === "assists" && <div className="notice-card"><ShieldCheck size={21}/><div><strong>{`Career assists: Messi ${careerAssists.messi} · Ronaldo ${careerAssists.ronaldo}.`}</strong><p>{`${liveData.coverageNote ? "These combine the reviewed baseline and the sourced match records in the public update log. Provider assist definitions may differ." : "These use the named statistical reference’s conventional-assist totals."} The Champions League view separately uses UEFA’s definition: 40 and 42. `}{articles.some(article => article.slug === "why-assist-totals-differ") && <Link href="/insights/why-assist-totals-differ">Why totals can differ <ArrowRight size={13}/></Link>}</p></div></div>}
    {(Object.hasOwn(toolPages, slug) || slug === "scoring-calculator") && <ToolNavigation current={slug}/>}
    {slug === "tools" && <><ToolCards/><div className="prose panel"><h2>Built for curious football fans</h2><p>Our tools turn the published records into questions, charts and calculations you can explore. Every tool runs on this website, with no embedded third-party game or account required.</p><p>Quiz answers and chart totals come from the same dataset as the comparison pages. Scenarios use your assumptions. Source references remain available so you can check the underlying records.</p><Link className="text-link" href="/methodology">Sources &amp; counting rules</Link></div></>}
    {slug === "football-quiz" && <FootballQuiz/>}
    {slug === "vote" && <FanVote/>}
    {slug === "career-timeline" && <CareerTimeline/>}
    {slug === "milestone-planner" && <MilestonePlanner/>}
    {slug === "scoring-calculator" && <><ScoringCalculator /><EditorialCards limit={3} calculatorsOnly/></>}
    {slug === "records" && <CurrentHighlights />}
    {page.scope && <><Comparison initialScope={page.scope} initialGroup={page.scoring ? "scoring" : "overview"} focusMetric={page.focusMetric}>{slug === "international" && <ComparisonQuestions slug={slug} data={liveData}/>}</Comparison>{slug === "clubs" && <ClubBreakdown />}{slug !== "international" && <ComparisonQuestions slug={slug} data={liveData}/>}<RelatedReading path={`/${slug}`} /></>}
    {(slug === "honours" || isAwardSlug(slug)) && <HonoursNavigation current={slug} />}
    {isAwardSlug(slug) && <><AwardComparison slug={slug} /><RelatedReading path={`/${slug}`} /></>}
    {slug === "honours" && <>
      <section className="honours-comparison" aria-label="Player honours comparison">
        <div className="snapshot-line"><span><span className="snapshot-dot"/> Team trophies · Through September 2026</span><Link href="/methodology">Sources &amp; counting rules <ShieldCheck size={12}/></Link></div>
        <PlayerMatchup values={teamTrophyTotals} label="OVERALL TROPHIES" accessibleLabel="overall team trophies" context="Club &amp; country · Through Sep 2026" exportData={{ title: "Overall trophies", context: "Club & country · Team honours", date: "2026-09-21", note: "Includes youth/Olympic titles and MLS conference championship. Individual awards excluded." }}/>
      </section>
      <TeamHonours />
      <RelatedReading path="/honours" />
      <ComparisonQuestions slug={slug} data={liveData}/>
      <div className="honours-summary">{(["messi", "ronaldo"] as const).map(id => <div className={`honour-player panel ${id}`} key={id}><span className="section-kicker">{players[id].name.toUpperCase()}</span><h2>{`${players[id].awards.length} Ballon d’Or awards`}</h2><div className="award-years">{players[id].awards.map(year => <span key={year}>{year}</span>)}</div></div>)}</div>
      <AwardChart full/><div className="prose panel"><h2>What this timeline measures</h2><p>Men’s Ballon d’Or and FIFA Ballon d’Or wins through the latest completed edition, 2025. These are individual awards, not team trophies. No Ballon d’Or was awarded in 2020.</p><p>Between 2008 and 2025, 17 awards were presented. Messi and Ronaldo won 13. The 2026 ceremony has not taken place at this snapshot date, so no 2026 winner is assumed.</p><a href={sources.ballon.url} target="_blank" rel="noreferrer">See the complete winners list at UEFA <ArrowUpRight size={14}/></a></div>
    </>}
    {slug === "methodology" && <Methodology />}
    {slug === "about" && <div className="prose panel"><h2>Perspective before verdicts</h2><p>The Rivalry is an independent football comparison project. We make statistics easier to explore without turning a choice of metrics into an objective verdict about the greatest player.</p><p>{`Our dataset includes published match records through ${liveData.snapshotLabel}. It covers 25 calendar years, eight clubs, goals, assists, minutes, scoring breakdowns and international tournaments. Each statistic shows its coverage; unknown classifications remain unverified.`}</p><h2>Made to be questioned</h2><p>Every comparison names its scope and links to supporting sources. Derived figures are explained, assist definitions stay attached to their provider, and categories that overlap are labelled.</p><h2>Independent by design</h2><p>This website is not affiliated with, endorsed by, or operated by either player, their clubs, national associations, UEFA or FIFA. Photographs and source names identify the subjects and evidence; they do not imply endorsement.</p><Link href="/methodology">Explore our methodology <ArrowRight size={14}/></Link></div>}
    {slug === "about" && <EditorialResponsibility />}
    {Object.hasOwn(policies, slug) && <PolicyContent policy={policies[slug]}/>}
    {slug === "about" && <section className="contact-summary"><h2>Follow The Rivalry</h2><SocialLinks showHandles /></section>}
    {slug === "contact" && <><div className="contact-summary"><h2>Contact the publisher</h2><p>Send general questions, corrections, privacy, accessibility or image-rights requests using the form below. Your message goes to the publisher’s private support inbox.</p><SocialLinks showHandles /></div><CorrectionForm/><div className="prose panel"><h2>Useful evidence makes a difference</h2><p>Include the competition, cutoff date and assist or goal definition. A different total can reflect a different scope rather than an error. A direct match record or source explanation is especially helpful.</p><p>When we adopt a correction, it belongs in the dataset’s revision history with the original value, new value, reason and source.</p></div></>}
    {slug === "credits" && <PhotographyCredits />}
  </div>;
}
async function Methodology() {
    const { datasetVersion, reviewedDate, scopes, snapshotDate, snapshotLabel, coverageNote } = await getPublishedData();
    return <>{coverageNote && <div className="prose panel"><p>{coverageNote}</p><Link href="/updates">Published match updates ↗</Link></div>}<div className="methodology-status panel"><ShieldCheck size={26}/><div><h2>{`Updated through ${snapshotLabel}.`}</h2><p>Data cutoff: <time dateTime={snapshotDate}>{snapshotLabel}</time> · Source review: <time dateTime={reviewedDate}>{reviewedDate}</time>{` · Edition ${datasetVersion}`}</p></div><span className="snapshot-badge">2026 DATA EDITION</span></div><div className="prose panel"><h2>What was updated</h2><p>The September 2026 release replaces the old 2024 career totals and adds calendar years through 2026. It contains career, club, country, World Cup, continental tournament, league, European-club and direct-meeting views. Every goal, assist, appearance and minute in the calendar-year series reconciles with the career total.</p><h2>Where the figures come from</h2><p>Current detailed totals come from the named secondary statistical reference, Messi vs Ronaldo App. Individual club and calendar-year pages link directly to their evidence. UEFA is the primary source for Champions League goals, appearances and assists and the Ballon d’Or winners. News reports corroborate recent scoring milestones. These are reviewed source figures, not a claim that every match event has been independently audited.</p><h2>The comparison boundaries</h2><ul><li>Career totals include senior competitive club games and recognized senior A internationals, including international friendlies.</li><li>Club friendlies, exhibitions, youth/reserve games and shootout kicks are excluded.</li><li>Champions League figures exclude qualifying. La Liga covers each complete Spanish league career.</li><li>The 2026 calendar year is incomplete. Earlier calendar years run January to December; the shared-Spain archive uses club seasons.</li><li>World Cup means the final tournament through 2026, excluding qualifiers. Copa América and Euros are separate competitions.</li><li>League statistics exclude MLS playoffs. Club statistics include them.</li><li>Club and country sum to career totals. Champions League, goal types and penalties are overlapping subsets; do not add them all together.</li></ul><h2>Calculated statistics</h2><p><Link href="/glossary">Football statistics glossary</Link></p><p>Goal contributions = goals + assists. Goals per appearance = goals ÷ appearances. Goals per 90 = goals × 90 ÷ minutes. Penalty conversion = penalty goals ÷ attempts × 100. Non-penalty goals = goals − penalties. Rates are calculated before rounding. A rate with no minutes or appearances is unavailable, not zero.</p><h2>Assist definitions and disputed counts</h2><p>Baseline career assists follow the secondary source: 424 Messi and 261 Ronaldo. Any later match additions are identified in the public update log with their own provider. UEFA reports 40 Messi and 42 Ronaldo Champions League assists; the career reference reports 41 for Ronaldo in that tournament. The UEFA view retains 42 and explains the difference. Do not subtract a UEFA assist subtotal from the other provider’s career total. Ronaldo’s Madrid count uses 450; the club’s 451 assigns a disputed deflected goal differently.</p><h2>Trophies need counting rules too</h2><p>Overall trophy totals sum the team honours listed in the table, including youth and Olympic titles and the MLS conference championship. Ballon d’Or and other individual awards are separate. The table identifies youth and Olympic awards, conference championships and senior titles. The Supporters’ Shield and MLS Cup are different achievements. Participation exceptions for super cups are stated next to the category.</p><h2>Freshness and remaining coverage</h2><p>{`This release is dated ${snapshotLabel}; it is not an automatic live feed. The protected admin dashboard publishes verified match updates without a rebuild. The public update log lists post-baseline records and provider definitions; verified scoring details update each breakdown and its date. Unknown classifications retain their last verified coverage. Open pages check for new publications automatically. Full match logs, arbitrary opponent/age filters and advanced event data such as xG are not yet included. Partial-coverage dribbling, shot or chance totals are not presented as complete career statistics.`}</p></div><div className="section-title-row"><div><span className="section-kicker">FOLLOW THE EVIDENCE</span><h2>The source register<span className="heading-dot">.</span></h2></div></div><div className="sources-grid">{Object.entries(sources).map(([id, source]) => <article id={id} className="source-register-card panel" key={id}><span className="source-register-label"><ShieldCheck size={15}/>{source.name}</span><h3>{source.title}</h3><p>{source.note}</p><a href={source.url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={15}/></a></article>)}</div><section className="panel coverage-panel"><div className="panel-heading"><div><span className="section-kicker">WHAT YOU CAN EXPLORE</span><h2>Coverage at a glance</h2></div><CalendarDays size={21}/></div><table className="coverage-table"><thead><tr><th>Comparison</th><th>Goals</th><th>Minutes</th><th>Assists</th></tr></thead><tbody>{scopeIds.map(id => <tr key={id}><th scope="row">{scopes[id].label}</th>{["goals", "minutes", "assists"].map(field => <td key={field}><Check size={16} aria-label="Available"/></td>)}</tr>)}</tbody></table></section><div className="prose panel"><h2>Revision history</h2><p>21 September 2026: replaced the end-of-2024 career figures (850 / 916) with 930 / 979. Added assists, appearances, minutes, scoring rates and goal types; 25 calendar years; eight club records; tournament comparisons and team honours. The old Spanish-season archive remains available as an explicitly historical section.</p><Link href="/contact">Submit a correction report <ArrowRight size={14}/></Link></div></>;
}
