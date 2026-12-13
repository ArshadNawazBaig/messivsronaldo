import { comparisonMetrics, coverageLabel, displayModes, formatStat, sheetMetrics } from "@/lib/comparison-display";
import { players, type GoalMode, type Metric, type MetricGroup, type PlayerId, type Scope } from "@/lib/football";
import { ComparisonTable, LeaderKey, StatLeader } from "./comparison-table";
import { StatImageButton } from "./admin-stat-export";
import { useFootballData } from "./data-provider";
import styles from "./comparison-metrics.module.css";

function CardValue({ metric, player }: { metric: Metric; player: PlayerId }) {
  const number = formatStat(metric.values[player], metric.decimals) + (metric.unit ?? "");
  const playingTime = metric.id === "minutes" || metric.id === "appearances";
  return (
    <td role="cell" className={styles[player]}>
      <div className={`metric-number ${styles.value}`} data-long={number.length > 5}>
        {number}
        {!playingTime && <StatLeader metric={metric} player={player} />}
      </div>
      <span className={styles.name} aria-hidden="true">{players[player].short}</span>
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

  const title = `${scope.label}: Messi versus Ronaldo. Our methodology explains the counting rules.`;
  const emptyMessage = onlyDifferences
    ? "No differences to show. Try including tied statistics."
    : mode !== "total"
    ? "There is no complete sample for these rates. Select Totals to see the available records."
    : "No records are available for this category.";
  const displayed = rows.map(metric => ({
    ...metric,
    coverage: coverageLabel(metric.coverage),
    action: (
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
    ),
  }));

  return (
    <>
      {mode !== "total" && (
        <p className={cards ? styles.rate : "rate-explanation"}>
          {displayModes[mode]} rates use the full sample. Categories with incomplete match coverage are omitted.
        </p>
      )}
      <div className={`comparison-legend ${cards ? styles.legend : ""}`}>
        <LeaderKey />
        <span>Both starred = tied</span>
        {rows.some(m => m.lowerIsBetter) && (
          <span>{cards ? "Fewer minutes per goal or assist is better" : "Lower minutes per goal is better"}</span>
        )}
      </div>
      {cards ? (
        <div className={styles.wrap}>
          {/* Keep the column and row associations when the sheet lays out rows as cards. */}
          <table role="table" className={styles.grid}>
            <caption className="sr-only">{title}</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">LIONEL MESSI</th>
                <th scope="col">{displayModes[mode]}</th>
                <th scope="col">CRISTIANO RONALDO</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {!displayed.length && <tr className={styles.empty}><td colSpan={3}>{emptyMessage}</td></tr>}
              {displayed.map(metric => (
                <tr key={metric.id} role="row" data-metric={metric.id}>
                  <CardValue metric={metric} player="messi" />
                  <th role="rowheader" scope="row">
                    <span className={styles.label}>
                      {metric.label}
                      {metric.coverage && <small className="metric-coverage">{metric.coverage}</small>}
                    </span>
                    {metric.action}
                  </th>
                  <CardValue metric={metric} player="ronaldo" />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ComparisonTable title={title} rows={displayed} emptyMessage={emptyMessage}
          heading={mode === "total" ? scope.shortLabel : displayModes[mode]} />
      )}
    </>
  );
}
