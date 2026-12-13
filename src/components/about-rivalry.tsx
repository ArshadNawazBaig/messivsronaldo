import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getGoalValues, type Scope } from "@/lib/football";
import Link from "./public-link";
import styles from "./about-rivalry.module.css";

const rules = [
  {
    title: "Does a friendly count?",
    detail: "A senior friendly for Argentina or Portugal counts. A club friendly doesn’t. We include competitive senior club games and recognised senior internationals.",
  },
  {
    title: "What about shootouts?",
    detail: "A penalty scored in extra time goes into the career total. A successful kick in the shootout a few minutes later stays out.",
  },
  {
    title: "What if a detail is missing?",
    detail: "We can know who scored without knowing which foot he used. The goal counts. We leave the finish unclassified until we can verify it.",
  },
];

function CareerExample({ career }: { career: Scope }) {
  const { goals, minutes } = career;
  const rates = getGoalValues(career, "per-90");
  const messiRate = rates.messi.toFixed(2);
  const ronaldoRate = rates.ronaldo.toFixed(2);
  const gap = Math.abs(goals.messi - goals.ronaldo);
  const minuteGap = Math.abs(minutes.messi - minutes.ronaldo);
  const totalLeader = goals.messi > goals.ronaldo ? "Messi" : "Ronaldo";
  const rateLeader = Number(messiRate) > Number(ronaldoRate) ? "Messi" : "Ronaldo";

  return <section className={styles.example} aria-labelledby="career-example">
    <div>
      <span className={styles.kicker}>Why we built The Rivalry</span>
      <h2 id="career-example">Who scored more?<br />Who scored more often?</h2>
      <p>
        {gap === 0 ? "Their career goal totals are level." : `${totalLeader} has scored ${gap} more career ${gap === 1 ? "goal" : "goals"}.`}{" "}
        {messiRate === ronaldoRate ? "Their scoring rates are level to two decimal places." : `${rateLeader} has the higher scoring rate per 90 minutes.`}
      </p>
      <p>
        {minuteGap > 0 && `${minutes.messi > minutes.ronaldo ? "Messi" : "Ronaldo"} has played ${minuteGap.toLocaleString("en-US")} more ${minuteGap === 1 ? "minute" : "minutes"}. `}
        To compare scoring rates, we divide each player’s goals by his minutes on the pitch and multiply by 90.
      </p>
      <Link className={styles.link} href="/compare">Compare their careers <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
    <table className={styles.totals}>
      <caption className="sr-only">Senior career scoring comparison</caption>
      <thead>
        <tr><th scope="col">Messi</th><th scope="col">Career</th><th scope="col">Ronaldo</th></tr>
      </thead>
      <tbody>
        <tr><td>{goals.messi.toLocaleString("en-US")}</td><th scope="row">Goals</th><td>{goals.ronaldo.toLocaleString("en-US")}</td></tr>
        <tr><td>{minutes.messi.toLocaleString("en-US")}</td><th scope="row">Minutes played</th><td>{minutes.ronaldo.toLocaleString("en-US")}</td></tr>
        <tr><td>{messiRate}</td><th scope="row">Goals per 90</th><td>{ronaldoRate}</td></tr>
      </tbody>
    </table>
  </section>;
}

export function AboutRivalry({ career }: { career: Scope }) {
  return <div className={styles.about}>
    <CareerExample career={career} />

    <section aria-labelledby="counting-rules">
      <div className={styles.sectionHeading}>
        <h2 id="counting-rules">What counts as a career goal?</h2>
        <Link className={styles.link} href="/methodology">Read our methodology <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <ol className={styles.rules}>
        {rules.map(({ title, detail }, index) => <li key={title}>
          <span aria-hidden="true">0{index + 1}</span>
          <h3>{title}</h3>
          <p>{detail}</p>
        </li>)}
      </ol>
    </section>

    <section id="editorial-responsibility" className={styles.standards} aria-labelledby="editor">
      <div>
        <h2 id="editor">Editorial responsibility</h2>
        <p>The Rivalry is responsible for the data, analysis and corrections published here. We operate independently of both players, their clubs, national associations and football governing bodies.</p>
        <h3>How we check the records</h3>
        <p>We check the team, opponent, competition and result against match reports. We reconcile the <Link href="/match-history">match archive</Link> with totals by player, team and year. Assists and goal types need separate checks because the final score alone can’t confirm them.</p>
        <p>Software flags inconsistencies. AI helps with drafting and calculations. We check factual claims against the records and distinguish them from our own tactical analysis.</p>
      </div>
      <div className={styles.corrections}>
        <h3>Spotted a mistake?</h3>
        <p>Tell us the player, opponent, competition and figure you’d change. A match report helps us check your claim.</p>
        <p>We review reports privately before changing a record. You can check the latest additions to the career totals in our <Link href="/updates">match update log</Link>.</p>
        <Link className="small-button" href="/contact">Send a correction</Link>
      </div>
    </section>

    <section className={styles.explore} aria-labelledby="explore">
      <div>
        <h2 id="explore">Put a claim to the test</h2>
        <Link href="/compare-seasons">How do their best seasons compare? <ArrowUpRight size={17} aria-hidden="true" /></Link>
        <Link href="/goals-by-opponent">Who scored more against your club? <ArrowUpRight size={17} aria-hidden="true" /></Link>
        <Link href="/big-games">Who scored in finals and knockout games? <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
      <div>
        <h2>Using our numbers</h2>
        <p>You can download a chart from the season comparison. If you quote our analysis, credit The Rivalry and link to the comparison so readers can check the figures.</p>
        <Link href="/terms#using-the-content">Read our sharing guidelines <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
  </div>;
}
