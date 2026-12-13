import { pointsAdded, type Appearance } from "@/lib/match-history";
import styles from "./match-history.module.css";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function MatchList({ rows, points = false }: { rows: Appearance[]; points?: boolean }) {
  return <ul className={styles.list}>
    {rows.map(row => {
      const { player, team, opponent, competition, goals, score, stage } = row;
      const extra = points && pointsAdded(row);
      return <li key={`${player}-${row.date}-${opponent}`}>
        <div className={styles.player}>
          <strong className={styles[player]}>{player === "messi" ? "Messi" : "Ronaldo"}</strong>
          <time dateTime={row.date}>{date.format(new Date(row.date))}</time>
        </div>
        <div className={styles.fixture}>
          <strong>{team} <b>{score ? score.join("–") : "vs"}</b> {opponent}</strong>
          <small>{competition}{stage && stage !== "League" && ` · ${stage}`}</small>
        </div>
        <div className={styles.result}>
          <strong className={styles[player]}>{goals} {goals === 1 ? "goal" : "goals"}</strong>
          {!points && row.career !== undefined && <small>{row.career.toLocaleString("en-US")} career goals</small>}
          {typeof extra === "number" && score &&
            <small>Without goals {score[0] - goals}–{score[1]} · <b>+{extra} pts</b></small>}
        </div>
      </li>;
    })}
  </ul>;
}
