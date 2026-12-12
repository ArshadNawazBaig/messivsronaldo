import { PageContext } from '@/components/page-context';
import Link from '@/components/public-link';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { ComparisonGuide } from '@/components/comparison-guide';
import { Comparison, ExploreCards } from '@/components/comparison';
import { AwardChart } from '@/components/award-chart';
import { EditorialCards } from '@/components/editorial';
import { CurrentHighlights } from '@/components/expanded-details';
import { getPublishedData } from '@/lib/server-data';
import { pageMetadata } from '@/lib/site';
import { RecordAnswers } from '@/components/record-answers';
import { buildRecordAnswers } from '@/lib/record-answers';
import { ToolCards } from '@/components/tool-cards';
import { getPublishedArticles } from '@/lib/blog/server';
import { homeTitle } from '@/lib/home-content';
import styles from './home.module.css';
export async function generateMetadata() {
  const { snapshotLabel } = await getPublishedData();
  return pageMetadata(
    homeTitle,
    `Compare Messi vs Ronaldo career goals, assists, trophies and scoring rates. Explore club, World Cup and Champions League records. Data through ${snapshotLabel}.`,
    '/',
  );
}
export default async function Home() {
  const hasPeakArticle = (await getPublishedArticles()).some(article => article.slug === "messi-2012-vs-ronaldo-2013-goals");
  const data = await getPublishedData();
  return (
    <div className={`page-container home-page ${styles.home}`}>
      <PageContext
        path="/"
        title={homeTitle}
        players={['messi', 'ronaldo']}
        mainEntityId="#comparison-dataset"
        breadcrumbs={[]}
      />
      <div className={styles.edition}>
        <span>FOOTBALL / PLAYER COMPARISON</span>
        <Link href="/updates" className={styles.updated}>
          <span>Last updated <time dateTime={data.lastUpdatedAt}>{data.lastUpdatedLabel}</time></span>
        </Link>
      </div>
      <section className={`page-intro ${styles.intro}`} id="page-introduction">
        <div>
          <h1>
            Messi
            <span className="title-vs">vs</span>
             Ronaldo
          </h1>
          <p>
            Career and competition records for Lionel Messi and Cristiano Ronaldo.
          </p>
        </div>
        <Link className={styles.methodology} href="/methodology">
          How we count
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </section>
      <Comparison homepage />
      <nav className="comparison-reading" aria-label="More comparisons">
        <Link href="/international">International goals and assists</Link>
        <Link href="/penalties">Penalty goals and conversion</Link>
        {hasPeakArticle && <Link href="/insights/messi-2012-vs-ronaldo-2013-goals">Peak calendar years</Link>}
      </nav>
      <div className={styles.section} id="home-explore">
        <ExploreCards />
      </div>
      <div className={styles.section}>
        <div className="section-title-row">
          <h2>2026 highlights</h2>
          <Link href="/2026" className="text-link">2026 stats<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <CurrentHighlights />
      </div>
      <div className={styles.section} id="home-awards"><AwardChart /></div>
      <div className={styles.section} id="home-tools"><ToolCards compact /></div>
      <div className={styles.section} id="home-reading"><EditorialCards limit={3} /></div>
      <RecordAnswers answers={buildRecordAnswers(data)} compact />
      <ComparisonGuide />
      <section className={styles.trust}>
        <div>
          <span className="section-kicker">ABOUT THE DATA</span>
          <h2>Sources &amp; methodology</h2>
          <p>
            Every statistic links to its source. Counting rules, coverage dates and corrections are public.
          </p>
        </div>
        <div className={styles.trustLinks}>
          <Link href="/methodology">Sources &amp; methodology <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <Link href="/updates">Public update log<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
      <div className={styles.backToData}>
        <a href="#comparison">
          Back to the comparison
          <ArrowUp size={15} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
