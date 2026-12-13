import { Star } from "lucide-react";
import type { ReactNode } from "react";
import type { SummaryRow } from "@/lib/archive-summary";
import { comparisonPrecision, formatStat } from "@/lib/comparison-display";
import { players, type PlayerId } from "@/lib/football";
import styles from "./comparison-table.module.css";

type ComparisonRow = SummaryRow & {
  id?: string;
  unit?: string;
  coverage?: string;
  action?: ReactNode;
};

export function LeaderKey() {
  return (
    <span className={styles.key}>
      <Star size={13} fill="currentColor" aria-hidden="true" />
      Leads this stat
    </span>
  );
}

export function StatLeader({ metric, player }: { metric: SummaryRow; player: PlayerId }) {
  const value = metric.values[player];
  const other = metric.values[player === "messi" ? "ronaldo" : "messi"];
  if (value === null || other === null) return null;
  const tied = value === other;
  if (!tied && (metric.lowerIsBetter ? value > other : value < other)) return null;
  const description = `${players[player].short} ${tied ? "is tied for" : "leads"} ${metric.label.toLowerCase()}${
    tied ? "" : metric.lowerIsBetter ? " (lower is better)" : " (higher value)"
  }`;
  return (
    <span className="leader-mark" role="img" aria-label={description} title={description}>
      <Star size={14} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}

type ScoreProps = {
  player: PlayerId;
  value: number | null;
  peak: number;
  decimals: number;
  unit?: string;
  children?: ReactNode;
};

export function ComparisonScore({ player, value, peak, decimals, unit, children }: ScoreProps) {
  return (
    <div className={`${styles.score} ${styles[player]}`}>
      <span className={`metric-number ${styles.number}`}>
        {formatStat(value, decimals)}{value !== null && unit}{children}
      </span>
      <span className={styles.track} aria-hidden="true">
        {value !== null && <span style={{ width: `${peak ? value / peak * 100 : 0}%` }} />}
      </span>
    </div>
  );
}

function PlayerCell({ row, player, decimals }: { row: ComparisonRow; player: PlayerId; decimals: number }) {
  const { messi, ronaldo } = row.values;
  return (
    <td data-player={player}>
      <ComparisonScore player={player} value={row.values[player]} peak={Math.max(messi ?? 0, ronaldo ?? 0)}
        decimals={decimals} unit={row.unit}>
        <StatLeader metric={row} player={player} />
      </ComparisonScore>
    </td>
  );
}

type FrameProps = {
  title: string;
  heading?: string;
  periods?: Record<PlayerId, string>;
  showCaption?: boolean;
};

export function ComparisonTableFrame({
  title, heading = "Statistic", periods, showCaption, className = "", children,
}: FrameProps & { className?: string; children: ReactNode }) {
  return (
    <div className={`stats-table-wrap ${styles.wrap}`}>
      <table className={`stats-table ${styles.table} ${className}`} dir="ltr">
        <caption className={showCaption ? undefined : "sr-only"} dir="auto">{title}</caption>
        <thead>
          <tr>
            <th scope="col"><span>Lionel </span>Messi{periods && <small>{periods.messi}</small>}</th>
            <th scope="col">{heading}</th>
            <th scope="col"><span>Cristiano </span>Ronaldo{periods && <small>{periods.ronaldo}</small>}</th>
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

export function ComparisonStatRow({ row, headerId }: { row: ComparisonRow; headerId?: string }) {
  const decimals = comparisonPrecision(row.values, row.decimals);
  return (
    <tr data-metric={row.id}>
      <PlayerCell row={row} player="messi" decimals={decimals} />
      <th id={headerId} scope="row" dir="auto">
        {row.label}
        {row.coverage && <small className="metric-coverage">{row.coverage}</small>}
        {row.action}
      </th>
      <PlayerCell row={row} player="ronaldo" decimals={decimals} />
    </tr>
  );
}

export function ComparisonTable({ rows, emptyMessage, ...frame }: FrameProps & {
  rows: ComparisonRow[];
  emptyMessage?: string;
}) {
  return (
    <ComparisonTableFrame {...frame}>
      <tbody>
        {!rows.length && <tr><td colSpan={3}>{emptyMessage}</td></tr>}
        {rows.map(row => <ComparisonStatRow key={row.id ?? row.label} row={row} />)}
      </tbody>
    </ComparisonTableFrame>
  );
}
