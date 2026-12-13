import { packMatches } from "@/lib/match-payload";
import { getPublishedSnapshot } from "@/lib/server-data";
import { matchHistory, publishedMatches } from "@/lib/match-records";
import { raceProgress, yearlyExamples, type MatchView } from "@/lib/match-history";
import { snapshotDate, scopes, type Pair } from "@/lib/data";
import { CareerTimeline } from "./career-timeline";
import { InteractiveChart } from "./interactive-chart";
import { MatchExplorer } from "./match-explorer";
import Link from "./public-link";
import styles from "./match-history.module.css";

export async function TimelineWithMatches() {
  const { records } = await getPublishedSnapshot();
  return <CareerTimeline examples={yearlyExamples(matchHistory(records))}/>;
}

export async function MatchArchive({ view }: { view: MatchView }) {
  const { records } = await getPublishedSnapshot();
  const rows = matchHistory(records);
  return <>
    <MatchExplorer key={view} view={view} archive={packMatches(rows)}/>
    <section className="prose panel" id="coverage">
      <h2>Which matches are included?</h2>
      <p>We have {rows.length.toLocaleString("en-US")} senior appearances on file. The archive includes international matches,
        league and cup games from both players’ senior debuts. Each row represents one player’s appearance.
        Career totals beside a match include every earlier goal, even when you filter the list.</p>
      <p>Open the <Link href="/compare">career comparison</Link> for minutes and assists. You can also
        {" "}<Link href="/career-timeline">trace the goals year by year</Link> or <Link href="/records">follow the race to 1,000</Link>.</p>
      <p>Found a discrepancy? <Link href="/contact">Suggest a correction</Link>.</p>
    </section>
  </>;
}

export function MatchSources() {
  return <section className="prose panel" id="match-sources">
    <h2>Match history and points won</h2>
    <p>Our <Link href="/match-history">match archive</Link> is separate from the career totals. We match player, team, opponent and date,
      then check goals against the team score. We reconcile appearances and goals for each player and calendar year against the published totals. Each game counts once per player. We review assists and minutes separately.</p>
    <p>We compare match reports, lineups and individual goal records before updating the database. A correction takes priority over an earlier entry.
      We leave the score blank if the details no longer agree. Roberto Mamrud compiled the historical international appearance lists.</p>
    <p>We count each leg of a final or semi-final as a separate match. In MLS, a conference final is a semi-final of the full competition.
      In the <Link href="/big-games">knockout comparison</Link>, third-place games are excluded. Match dates may differ by one day across time zones.</p>
    <p>Scores show the player’s team first, including extra time and excluding penalty shootouts.
      The <Link href="/points-contribution">points comparison</Link> subtracts a player’s goals from that score and compares the points
      for each result (three for a win, one for a draw). We hold every other goal constant. The calculation excludes assists,
      friendlies, knockout ties, Leagues Cup matches with shootout bonus points and games without a known score. It describes score changes and cannot predict how a match would have played out.</p>
  </section>;
}

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" });
const remaining = (goals: Pair) => ({ messi: Math.max(0,1000 - goals.messi), ronaldo: Math.max(0,1000 - goals.ronaldo) });

export async function RaceProgress({ current }: { current: Pair }) {
  const { records } = await getPublishedSnapshot();
  const steps = raceProgress(publishedMatches(records), current);
  if (!steps.length) return null;
  const baseline = scopes.career.goals;
  const totals = { ...baseline };
  const points = [...steps].reverse().map(step => {
    totals[step.player] = step.total;
    return {
      id: `${step.date}-${step.player}`, label: date.format(new Date(step.date)),
      values: { remaining: remaining(totals), added: { messi: totals.messi - baseline.messi, ronaldo: totals.ronaldo - baseline.ronaldo } },
      note: `${step.team} vs ${step.opponent} · ${step.goals} ${step.goals === 1 ? "goal" : "goals"} · ${step.total} career goals`,
      href: `#race-${step.player}-${step.date}`,
    };
  });

  return <div id="goal-progress">
    <InteractiveChart title="Race to 1,000 · Match progress" source="/updates" sourceLabel="Published match updates"
      metrics={[
        { id: "remaining", label: "Goals left to reach 1,000", explanation: "Fewer goals remaining means the player is closer. Each step is one appearance and leaves the other player’s total unchanged." },
        { id: "added", label: "Goals since the starting total", explanation: "Each step adds the goals from one appearance. Matches without a goal keep the line level." },
      ]}
      exportNote={`One step per appearance after ${snapshotDate}. Starting totals of ${baseline.messi} for Messi and ${baseline.ronaldo} for Ronaldo.`}
      records={[{ id: "start", label: date.format(new Date(snapshotDate)), values: { remaining: remaining(baseline), added: { messi: 0, ronaldo: 0 } }, note: "Published starting totals", href: "/methodology" }, ...points]}/>
    <section className={styles.panel} aria-label="Career goals after each match">
      <div className={styles.heading}><h2>Goals after each match</h2><Link className="text-link" href="/milestone-planner">Try a scoring pace</Link></div>
      <p className={styles.note}>Starting totals of {baseline.messi} for Messi and {baseline.ronaldo} for Ronaldo. The most recent appearances come first.</p>
      <ol className={styles.race}>
        {steps.map(step => <li key={`${step.player}-${step.date}`} id={`race-${step.player}-${step.date}`}>
          <div><strong className={styles[step.player]}>{step.player === "messi" ? "Messi" : "Ronaldo"}</strong> vs {step.opponent}
            <small><time dateTime={step.date}>{date.format(new Date(step.date))}</time> · {step.competition}</small></div>
          <b>+{step.goals}<small>{step.total.toLocaleString("en-US")} career goals</small></b>
          <b className={styles[step.player]}>{step.remaining}<small>to reach 1,000</small></b>
        </li>)}
      </ol>
      <p className={styles.credits}><Link href="/match-history">See career totals after every appearance</Link> · <Link href="/updates">Review published updates</Link></p>
    </section>
  </div>;
}
