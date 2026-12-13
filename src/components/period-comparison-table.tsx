import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { comparisonPrecision, formatStat } from "@/lib/comparison-display";
import { players, type PlayerId } from "@/lib/football";
import { ComparisonScore } from "./comparison-table";
import Link from "./public-link";
import styles from "./period-comparison-table.module.css";

type PeriodRow = {
  label: string;
  href?: string;
  note?: string;
  values: Record<PlayerId, number | null>;
  action?: ReactNode;
};

type PeriodTableProps = {
  variant: "calendar" | "club" | "timeline";
  caption: string;
  rows: PeriodRow[];
  decimals?: number;
};

export function PeriodComparisonTable({ variant, caption, rows, decimals = 0 }: PeriodTableProps) {
  // Both halves share one scale so bar lengths are comparable across periods.
  const peak = Math.max(0, ...rows.flatMap(({ values }) => [values.messi ?? 0, values.ronaldo ?? 0]));
  const showDifference = variant !== "timeline";

  return (
    <div className={`year-table-wrap ${styles.wrap}`} role="region"
      aria-label={variant === "calendar" ? "Calendar-year statistics" : caption} tabIndex={0}>
      <table className={`year-table calendar-table ${styles.table}`} data-club-season-index={variant === "club" || undefined}>
        <caption className={showDifference ? "sr-only" : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{variant === "club" ? "SEASON" : "YEAR"}</th>
            <th scope="col" className={styles.messi}><span>MESSI</span></th>
            <th scope="col" className={styles.ronaldo}><span>RONALDO</span></th>
            {showDifference && <th scope="col">DIFFERENCE</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, href, note, values, action }) => {
            const { messi, ronaldo } = values;
            const gap = messi === null || ronaldo === null ? null : messi - ronaldo;
            const leader = gap === null || gap === 0 ? null : gap > 0 ? "messi" : "ronaldo";
            const digits = comparisonPrecision(values, decimals, showDifference);

            return (
              <tr key={label}>
                <th scope="row">
                  {href ? <Link href={href}>{label}</Link> : <strong>{label}</strong>}
                  {note && <small>{note}</small>}
                  {action}
                </th>
                {(["messi", "ronaldo"] as const).map(player => (
                  <td key={player} data-player={player}>
                    <ComparisonScore player={player} value={values[player]} peak={peak} decimals={digits} />
                  </td>
                ))}
                {showDifference && <td>
                  {gap === null ? "—" : leader ? (
                    <span className={`${styles.difference} ${styles[leader]}`}>
                      <Star size={12} fill="currentColor" aria-hidden="true" />
                      {players[leader].short} <b>+{formatStat(Math.abs(gap), digits)}</b>
                    </span>
                  ) : <span className={styles.difference}>Level</span>}
                </td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
