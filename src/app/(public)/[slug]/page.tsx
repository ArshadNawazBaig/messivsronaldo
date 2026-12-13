import { EditorialResponsibility } from "@/components/editorial-responsibility";
import { ArtworkCredits } from "@/components/artwork-credits";
import { getArticleNavigation } from "@/lib/blog/server";
import { PageContext } from "@/components/page-context";
import { StatGlossary } from "@/components/stat-glossary";
import { getPublishedData } from "@/lib/server-data";
import Link from "@/components/public-link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, Check, ShieldCheck } from "lucide-react";
import { ClubBreakdown, TeamHonours, CurrentHighlights } from "@/components/expanded-details";
import { teamHonoursDate, teamTrophyTotals } from "@/lib/team-honours";
import { Comparison } from "@/components/comparison";
import { PageIntro } from "@/components/rivalry-hero";
import { FeaturedStat } from "@/components/comparison-card";
import { AwardChart } from "@/components/award-chart";
import { AwardComparison, HonoursNavigation } from "@/components/award-comparison";
import { isAwardSlug } from "@/lib/awards";
import { CorrectionForm } from "@/components/correction-form";
import { players, scopeIds } from "@/lib/data";
import { jsonLd, missingPageMetadata, pageMetadata, siteUrl } from "@/lib/site";
import { contentPages as pages } from "@/lib/content-pages";
import { policies } from "@/lib/policies";
import { PolicyContent } from "@/components/policy-content";
import { ScoringCalculator } from "@/components/scoring-calculator";
import { EditorialCards } from "@/components/editorial";
import { FootballQuiz } from "@/components/football-quiz";
import { FanVote } from "@/components/fan-vote";
import { SeasonComparison } from "@/components/season-comparison";
import { MatchArchive, MatchSources, RaceProgress, TimelineWithMatches } from "@/components/match-evidence";
import { MilestonePlanner } from "@/components/milestone-planner";
import { ToolCards, ToolNavigation } from "@/components/tool-cards";
import { toolPages } from "@/lib/tools";
import { viewForPath } from "@/lib/match-history";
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

    return {
        ...page,
        introduction: comparisonIntro(slug, data, teamTrophyTotals) ?? page.description,
        description: comparisonIntro(slug, data, teamTrophyTotals, "metadata") ?? comparisonDescription(page, data),
    };
}
// Keep on-demand rendering enabled for pages invalidated by a publication.
export function generateStaticParams() {
    return Object.keys(pages).map(slug => ({ slug }));
}
export async function generateMetadata({ params }: {
    params: Promise<{
        slug: string;
    }>;
}) {
    const { slug } = await params;
    const page = await getPage(slug);
    if (!page)
        return missingPageMetadata;
    return pageMetadata(page.title, page.description, `/${slug}`);
}
export default async function ContentPage({ params }: {
    params: Promise<{
        slug: string;
    }>;
}) {
    const { slug } = await params;
    const page = await getPage(slug);
    if (!page)
        notFound();
    const liveData = await getPublishedData();
    const archiveView = viewForPath(`/${slug}`);
    const articles = slug === "assists" ? await getArticleNavigation() : [];
    const careerAssists = liveData.scopes.career.metrics.find(m => m.id === "assists")!.values;
    const heading = page.scope || isAwardSlug(slug) || slug === "answers" ? page.title : page.heading;
    const parent = isAwardSlug(slug) ? { path: "/honours", name: "Trophies & awards" }
      : Object.hasOwn(toolPages, slug) && slug !== "tools" || slug === "scoring-calculator" ? { path: "/tools", name: "Tools & games" }
      : slug === "glossary" ? { path: "/methodology", name: "Methodology" } : undefined;
    return <div className="page-container inner-page">
    <PageContext path={`/${slug}`} title={page.title} description={page.description}
      kind={slug === "about" ? "AboutPage" : slug === "contact" ? "ContactPage" : slug === "tools" ? "CollectionPage" : "WebPage"}
      players={archiveView || ["career-timeline", "compare-seasons"].includes(slug) || page.scope || slug === "honours" || isAwardSlug(slug) || slug === "answers" ? ["messi", "ronaldo"] : undefined}
      mainEntityId={page.scope ? "#comparison-dataset" : slug === "glossary" ? "#terms" : undefined}
      breadcrumbs={[{ path: "/", name: "Overview" }, ...(parent ? [parent] : []), { path: `/${slug}`, name: page.heading }]} />
    <PageIntro heading={heading}><p>{page.introduction}</p></PageIntro>
    {slug === "glossary" && <StatGlossary />}
    {slug === "answers" && <RecordAnswers answers={buildRecordAnswers(liveData)} />}
    {page.scope && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(comparisonDataset(liveData, page.scope, `/${slug}`, siteUrl, page.scoring)) }}/>}
    {slug === "assists" && <div className="notice-card"><ShieldCheck size={21}/><div><strong>{`Career assists: Messi ${careerAssists.messi} · Ronaldo ${careerAssists.ronaldo}.`}</strong><p>{`${liveData.coverageNote ? "These combine the reviewed totals and the matches in the public update log. Assist definitions may differ." : "These use the named statistical reference’s conventional-assist totals."} The Champions League view separately uses UEFA’s definition: 40 and 42. `}{articles.some(article => article.slug === "why-assist-totals-differ") && <Link href="/insights/why-assist-totals-differ">Why totals can differ <ArrowRight size={13}/></Link>}</p></div></div>}
    {(Object.hasOwn(toolPages, slug) || slug === "scoring-calculator") && <ToolNavigation current={slug}/>}
    {slug === "tools" && <><ToolCards/><div className="prose panel"><h2>Built for curious football fans</h2><p>Our tools turn the published records into questions, charts and calculations you can explore. Every tool runs on this website, with no embedded third-party game or account required.</p><p>Quiz answers and chart totals come from the same dataset as the comparison pages. Scenarios use your assumptions. You can check individual games in the match archive.</p><Link className="text-link" href="/methodology">Counting rules</Link></div></>}
    {slug === "football-quiz" && <FootballQuiz/>}
    {slug === "vote" && <FanVote/>}
    {slug === "career-timeline" && <TimelineWithMatches/>}
    {archiveView && <MatchArchive view={archiveView}/>}
    {slug === "compare-seasons" && <SeasonComparison />}
    {slug === "compare" && <div className="archive-link"><Link href="/compare-seasons">Compare different seasons and download a chart</Link></div>}
    {slug === "milestone-planner" && <MilestonePlanner/>}
    {slug === "scoring-calculator" && <><ScoringCalculator /><EditorialCards limit={3} calculatorsOnly/></>}
    {slug === "records" && <><CurrentHighlights /><RaceProgress current={liveData.scopes.career.goals} /></>}
    {slug === "goals" && <div className="archive-link"><Link href="/records#goal-progress">Track the race to 1,000 after each match</Link><Link href="/goals-by-opponent">Goals by opponent</Link></div>}
    {slug === "head-to-head" && <div className="archive-link"><Link href="/big-games">Compare finals and knockout matches</Link></div>}
    {slug === "league" && <div className="archive-link"><Link href="/points-contribution">See which goals earned league points</Link></div>}
    {slug === "champions-league" && <div className="archive-link"><Link href="/goals-by-opponent#competition=Champions+League">Champions League goals by opponent</Link></div>}
    {slug === "la-liga" && <div className="archive-link"><Link href="/points-contribution#competition=La+Liga">La Liga points won by goals</Link></div>}
    {slug === "world-cup" && <div className="archive-link"><Link href="/big-games#competition=World+Cup">World Cup knockout matches</Link></div>}
    {page.scope && <><Comparison initialScope={page.scope} initialGroup={page.scoring ? "scoring" : "overview"} focusMetric={page.focusMetric}>{slug === "international" && <ComparisonQuestions slug={slug} data={liveData}/>}</Comparison>{slug === "clubs" && <ClubBreakdown />}{slug !== "international" && <ComparisonQuestions slug={slug} data={liveData}/>}<RelatedReading path={`/${slug}`} /></>}
    {(slug === "honours" || isAwardSlug(slug)) && <HonoursNavigation current={slug} />}
    {isAwardSlug(slug) && <><AwardComparison slug={slug} /><RelatedReading path={`/${slug}`} /></>}
    {slug === "honours" && <>
      <section className="honours-comparison" aria-label="Player honours comparison">
        <div className="snapshot-line"><span><span className="snapshot-dot"/> Team trophies</span><Link href="/methodology">Counting rules <ShieldCheck size={12}/></Link></div>
        <FeaturedStat stat={{ values:teamTrophyTotals, title: "Overall trophies", context: "Club & country · Team honours", date: teamHonoursDate, note: "Includes youth/Olympic titles and MLS conference championship. Individual awards excluded." }}/>
      </section>
      <TeamHonours />
      <RelatedReading path="/honours" />
      <ComparisonQuestions slug={slug} data={liveData}/>
      <div className="honours-summary">{(["messi", "ronaldo"] as const).map(id => <div className={`honour-player panel ${id}`} key={id}><span className="section-kicker">{players[id].name.toUpperCase()}</span><h2>{`${players[id].awards.length} Ballon d’Or awards`}</h2><div className="award-years">{players[id].awards.map(year => <span key={year}>{year}</span>)}</div></div>)}</div>
      <AwardChart full/><div className="prose panel"><h2>What this timeline measures</h2><p>Men’s Ballon d’Or and FIFA Ballon d’Or wins through 2026. These are individual awards. No Ballon d’Or was awarded in 2020.</p><p>Messi and Ronaldo won 13 of the 18 awards presented from 2008 to 2026. Harry Kane won the 2026 edition.</p></div>
    </>}
    {slug === "methodology" && <><Methodology /><MatchSources/></>}
    {slug === "about" && <div className="prose panel"><h2>Perspective before verdicts</h2><p>The Rivalry is an independent football comparison project. We make statistics easier to explore without turning a choice of metrics into an objective verdict about the greatest player.</p><p>{`Our published match records cover ${liveData.calendarYears.length} calendar years, eight clubs, goals, assists, minutes, scoring breakdowns and international tournaments. Each statistic shows its coverage; unknown classifications remain unverified.`}</p><h2>Made to be questioned</h2><p>Every comparison explains which games count. Derived figures are explained, we explain differences in assist definitions, and categories that overlap are labelled.</p><h2>Independent by design</h2><p>This website is not affiliated with, endorsed by, or operated by either player, their clubs, national associations, UEFA or FIFA. You can explore the records in our <Link href="/match-history">match archive</Link>.</p><Link href="/methodology">Explore our methodology <ArrowRight size={14}/></Link></div>}
    {slug === "about" && <EditorialResponsibility />}
    {Object.hasOwn(policies, slug) && <PolicyContent policy={policies[slug]}/>}
    {slug === "about" && <section className="contact-summary"><h2>Follow The Rivalry</h2><SocialLinks showHandles /></section>}
    {slug === "contact" && <><div className="contact-summary"><h2>Contact the publisher</h2><p>Send general questions, corrections, privacy, accessibility or image-rights requests using the form below. Your message goes to the publisher’s private support inbox.</p><SocialLinks showHandles /></div><CorrectionForm/><div className="prose panel"><h2>Useful evidence makes a difference</h2><p>Include the competition, cutoff date and assist or goal definition. A different total can reflect a different scope rather than an error. A direct match record or source explanation is especially helpful.</p><p>When we adopt a correction, it belongs in the dataset’s revision history with the original value, new value, reason and source.</p></div></>}
    {slug === "credits" && <ArtworkCredits />}
  </div>;
}
async function Methodology() {
    const { scopes, coverageNote } = await getPublishedData();
    return <>{coverageNote && <div className="prose panel"><p>{coverageNote}</p><Link href="/updates">Published match updates ↗</Link></div>}<div className="methodology-status panel"><ShieldCheck size={26}/><div><h2>How we verify the numbers</h2><p>We check each published match against the player’s team, opponent, competition and result before adding it to the career totals.</p></div><span className="snapshot-badge">2026 DATA EDITION</span></div><div className="prose panel"><h2>What was updated</h2><p>This edition replaces the old 2024 career totals and adds calendar years through 2026. It contains career, club, country, World Cup, continental tournament, league, European-club and direct-meeting views. Every goal, assist, appearance and minute in the calendar-year series reconciles with the career total.</p><h2>How we maintain the database</h2><p>Our <Link href="/match-history">match archive</Link> tracks senior appearances, goals, opponents and results. We check those records against match reports and reconcile the totals by player, team and calendar year. We review assists, minutes and goal types separately.</p><h2>The comparison boundaries</h2><ul><li>Career totals include senior competitive club games and recognized senior A internationals, including international friendlies.</li><li>Club friendlies, exhibitions, youth/reserve games and shootout kicks are excluded.</li><li>Champions League figures exclude qualifying. La Liga covers each complete Spanish league career.</li><li>The 2026 calendar year is incomplete. Earlier calendar years run January to December; the shared-Spain archive uses club seasons.</li><li>World Cup means the final tournament through 2026, excluding qualifiers. Copa América and Euros are separate competitions.</li><li>League statistics exclude MLS playoffs. Club statistics include them.</li><li>Club and country sum to career totals. Champions League, goal types and penalties are overlapping subsets; do not add them all together.</li></ul><h2>Calculated statistics</h2><p><Link href="/glossary">Football statistics glossary</Link></p><p>Goal contributions = goals + assists. Goals per appearance = goals ÷ appearances. Goals per 90 = goals × 90 ÷ minutes. Penalty conversion = penalty goals ÷ attempts × 100. Non-penalty goals = goals − penalties. Rates are calculated before rounding. A rate with no minutes or appearances is unavailable, not zero.</p><h2>Assist definitions and disputed counts</h2><p>Assist rules can differ across competitions. Our Champions League table counts 40 assists for Messi and 42 for Ronaldo. The career breakdown counts 41 for Ronaldo in that competition, so subtracting one table from the other would give a misleading total. We count 450 Real Madrid goals for Ronaldo. The club’s tally of 451 credits him with a disputed deflection.</p><h2>Trophies need counting rules too</h2><p>Overall trophy totals sum the team honours listed in the table, including youth and Olympic titles and the MLS conference championship. Ballon d’Or and other individual awards are separate. The table identifies youth and Olympic awards, conference championships and senior titles. The Supporters’ Shield and MLS Cup are different achievements. Participation exceptions for super cups are stated next to the category.</p><h2>Freshness and remaining coverage</h2><p>{`The public update log lists new match records and scoring details. We update each breakdown as we verify the scoring details. Unknown classifications retain their last verified coverage. Open pages check for new publications automatically. You can <Link href="/match-history">search recorded matches by opponent</Link>. The historical archive has gaps. Age filters and expected goals are unavailable. Partial-coverage dribbling, shot or chance totals are not presented as complete career statistics.`}</p></div><section className="panel coverage-panel"><div className="panel-heading"><div><span className="section-kicker">WHAT YOU CAN EXPLORE</span><h2>Coverage at a glance</h2></div><CalendarDays size={21}/></div><table className="coverage-table"><thead><tr><th>Comparison</th><th>Goals</th><th>Minutes</th><th>Assists</th></tr></thead><tbody>{scopeIds.map(id => <tr key={id}><th scope="row">{scopes[id].label}</th>{["goals", "minutes", "assists"].map(field => <td key={field}><Check size={16} aria-label="Available"/></td>)}</tr>)}</tbody></table></section><div className="prose panel"><h2>Revision history</h2><p>We replaced the end-of-2024 career figures (850 / 916) with 930 / 979. Added assists, appearances, minutes, scoring rates and goal types; 25 calendar years; eight club records; tournament comparisons and team honours. The old Spanish-season archive remains available as an explicitly historical section.</p><Link href="/contact">Submit a correction report <ArrowRight size={14}/></Link></div></>;
}
