import type { Pair } from "@/lib/football";
import { scoringComparison } from "@/lib/scoring-comparison";
import styles from "./archive-summary.module.css";

export function ScoringAnalysis({ goals, appearances, minutes, context }: {
  goals: Pair; appearances: Pair; minutes?: Pair; context: string;
}) {
  const comparison = scoringComparison(goals, appearances, minutes);
  const fmt = (value: number) => value.toLocaleString("en-US");
  const rate = (value: number | null) => value === null ? "—" : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const name = (id: "messi" | "ronaldo") => id === "messi" ? "Messi" : "Ronaldo";
  let interpretation: string;
  if (!comparison.comparable) {
    interpretation = "A rate comparison is unavailable because at least one player has no recorded appearances or playing time in this sample.";
  } else if (!comparison.rateLeader) {
    interpretation = "The scoring rates are equal in this sample.";
  } else if (!comparison.goalLeader) {
    interpretation = `With equal goal totals, ${name(comparison.rateLeader)} has the higher scoring rate.`;
  } else if (comparison.rateLeader !== comparison.goalLeader) {
    interpretation = `The total and rate have different leaders: ${name(comparison.rateLeader)} leads on scoring rate.`;
  } else {
    interpretation = "The same player leads both the total and the scoring rate.";
  }
  return <section className={styles.analysis} data-scoring-analysis>
    <h3>{`Reading the comparison: ${context}`}</h3>
    <p>{comparison.goalLeader ? `${name(comparison.goalLeader)} leads the goal total by ${fmt(comparison.goalGap)}.` : `Both players have ${fmt(goals.messi)} goals in this sample.`} {(comparison.basis === "minutes" ? `Per 90 minutes: Messi ${rate(comparison.rates.messi)}, Ronaldo ${rate(comparison.rates.ronaldo)}.` : `Per appearance: Messi ${rate(comparison.rates.messi)}, Ronaldo ${rate(comparison.rates.ronaldo)}.`)}</p>
    <p>{interpretation} {comparison.rateLeader && rate(comparison.rates.messi) === rate(comparison.rates.ronaldo) && "The displayed rates round to the same value; the unrounded rates differ."}</p>
    <p>These calculations use the table’s goals and playing sample. Rates do not adjust for opponents, teammates or role.</p>
  </section>;
}
