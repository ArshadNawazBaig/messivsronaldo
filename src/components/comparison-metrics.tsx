import { Star } from "lucide-react";
import { comparisonMetrics, coverageLabel, displayModes, formatStat, sheetMetrics } from "@/lib/comparison-display";
import { players, type GoalMode, type Metric, type MetricGroup, type PlayerId, type Scope } from "@/lib/football";
import { StatImageButton } from "./admin-stat-export";
import { useFootballData } from "./data-provider";
import styles from "./comparison-metrics.module.css";

export function StatLeader({ metric, player }: { metric: Metric; player: PlayerId }) {
  const other = player === "messi" ? "ronaldo" : "messi";
  const value = metric.values[player];
  const otherValue = metric.values[other];
  const tied = value === otherValue;
  const leads = metric.lowerIsBetter ? value < otherValue : value > otherValue;
  if (!tied && !leads) return null;
  const description = `${players[player].short} ${
    tied ? "is tied for" : "leads"
  } ${metric.label.toLowerCase()}${
    tied ? "" : metric.lowerIsBetter ? " (lower is better)" : " (higher value)"
  }`;
  return (
    <span className="leader-mark" role="img" aria-label={description} title={description}>
      <Star size={14} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}

function PlayerValue({ metric, player, cards }: { metric: Metric; player: PlayerId; cards: boolean }) {
  const value = metric.values[player];
  const number = formatStat(value, metric.decimals) + (metric.unit ?? "");
  const star = <StatLeader metric={metric} player={player} />;
  if (cards) {
    const playingTime = metric.id === "minutes" || metric.id === "appearances";
    return (
      <td role="cell" className={styles[player]}>
        <div className={`metric-number ${styles.value}`} data-long={number.length > 5}>
          {number}
          {!playingTime && star}
        </div>
        <span className={styles.name} aria-hidden="true">{players[player].short}</span>
      </td>
    );
  }

  const max = Math.max(metric.values.messi, metric.values.ronaldo) || 1;
  return (
    <td>
      <div className={`metric-number ${player}-text`}>
        {player === "ronaldo" && star}
        {number}
        {player === "messi" && star}
      </div>
      <div className="stat-track">
        <span className={`${player}-bar`} style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </td>
  );
}

type ComparisonMetricsProps = {
  scope: Scope;
  mode: GoalMode;
  cards: boolean;
  group?: MetricGroup | "all";
  onlyDifferences?: boolean;
  focusMetric?: string;
};

export function ComparisonMetrics({
  scope, mode, cards, group = "all", onlyDifferences = false, focusMetric,
}: ComparisonMetricsProps) {
  const { baselineDate } = useFootballData();
  const metrics = comparisonMetrics(scope, mode, baselineDate);
  const rows = (cards ? sheetMetrics(metrics) : metrics)
    .filter(m => (group === "all" || m.group === group) && (!onlyDifferences || m.values.messi !== m.values.ronaldo));
  if (focusMetric) rows.sort((a, b) => Number(b.id === focusMetric) - Number(a.id === focusMetric));

  return (
    <>
      {mode !== "total" && (
        <p className={cards ? styles.rate : "rate-explanation"}>
          {displayModes[mode]} rates use the full sample. Categories with incomplete match coverage are omitted.
        </p>
      )}
      <div className={`comparison-legend ${cards ? styles.legend : ""}`}>
        <span>
          <Star size={13} fill="currentColor" aria-hidden="true" />
          Leads this stat
        </span>
        <span>Both starred = tied</span>
        {rows.some(m => m.lowerIsBetter) && (
          <span>{cards ? "Fewer minutes per goal or assist is better" : "Lower minutes per goal is better"}</span>
        )}
      </div>
      <div className={cards ? styles.wrap : "stats-table-wrap"}>
        {/* Keep the column and row associations when the sheet lays out rows as cards. */}
        <table role="table" className={cards ? styles.grid : "stats-table"}>
          <caption className="sr-only">{`${scope.label}: Messi versus Ronaldo. Our methodology explains the counting rules.`}</caption>
          <thead className={cards ? "sr-only" : undefined}>
            <tr>
              <th className="messi-text" scope="col">
                {!cards && <span className="legend-dot messi-dot" />}
                LIONEL MESSI
              </th>
              <th scope="col">{cards || mode !== "total" ? displayModes[mode] : scope.shortLabel.toUpperCase()}</th>
              <th className="ronaldo-text" scope="col">
                CRISTIANO RONALDO
                {!cards && <span className="legend-dot ronaldo-dot" />}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {!rows.length && (
              <tr className={styles.empty}>
                <td colSpan={3}>
                  {onlyDifferences
                    ? "No differences to show. Try including tied statistics."
                    : mode !== "total"
                    ? "There is no complete sample for these rates. Select Totals to see the available records."
                    : "No records are available for this category."}
                </td>
              </tr>
            )}
            {rows.map(metric => {
              const coverage = coverageLabel(metric.coverage);
              return (
                <tr key={metric.id} role="row" data-metric={metric.id}>
                  <PlayerValue metric={metric} player="messi" cards={cards} />
                  <th role="rowheader" scope="row">
                    <span className={cards ? styles.label : "metric-label"}>
                      {metric.label}
                      {coverage && <small className="metric-coverage">{coverage}</small>}
                    </span>
                    <StatImageButton
                      stat={{
                        title: mode !== "total" ? metric.label + " · " + displayModes[mode] : metric.label,
                        context: scope.label,
                        values: metric.values,
                        decimals: metric.decimals,
                        unit: metric.unit,
                        lowerIsBetter: metric.lowerIsBetter,
                        date: metric.updatedThrough ?? (metric.group === "scoring" ? baselineDate : scope.updatedThrough),
                        note: metric.coverage ?? scope.period,
                      }}
                    />
                  </th>
                  <PlayerValue metric={metric} player="ronaldo" cards={cards} />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
