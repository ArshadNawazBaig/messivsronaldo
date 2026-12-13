import { players, type GoalMode, type Metric, type MetricGroup, type Pair, type PlayerId, type Scope, type ScopeId } from "./football";

export function comparisonHash(scope: ScopeId, mode: GoalMode, view: MetricGroup | "all", differences = false) {
  const params = new URLSearchParams({ scope, mode, view });
  if (differences) params.set("different", "1");
  return `#${params}`;
}

// Keep the full verification dates in the published records and exports.
// Public comparisons only need a note when the figures cover fewer matches.
export function coverageLabel(coverage?: string) {
  if (coverage?.includes("partial coverage")) return "Partial coverage";
  if (coverage?.startsWith("Through ")) return "Earlier records only";
  return undefined;
}

export function hasFullCoverage(metric: Metric, scope: Scope, baselineDate: string) {
  if (metric.group === "overview") return true;
  return (
    (metric.updatedThrough ?? baselineDate) >= scope.updatedThrough &&
    !metric.coverage?.includes("partial coverage")
  );
}

// Convert counts only. A partial scoring sample cannot be divided by minutes
// or appearances from the entire competition.
export function comparisonMetrics(scope: Scope, mode: GoalMode, baselineDate: string): Metric[] {
  if (mode === "total") return scope.metrics;
  const byTime = mode === "per-90";
  const sample = byTime ? scope.minutes : scope.appearances;
  if (sample.messi <= 0 || sample.ronaldo <= 0) return [];
  const factor = byTime ? 90 : 1;
  return scope.metrics
    .filter(
      (m) =>
        !m.unit &&
        !m.decimals &&
        m.id !== "appearances" &&
        m.id !== "minutes" &&
        hasFullCoverage(m, scope, baselineDate)
    )
    .map((m) => ({
      ...m,
      decimals: 2,
      values: {
        messi: (m.values.messi * factor) / sample.messi,
        ronaldo: (m.values.ronaldo * factor) / sample.ronaldo,
      },
    }));
}

const featuredSheetMetrics = [
  "goals", "assists", "appearances", "minutes",
  "goals-per-game", "minutes-per-goal", "minutes-per-contribution", "hatTricks",
];

// Keep a close lead visible, including the margin when it's shown in its own column.
export function comparisonPrecision(
  { messi, ronaldo }: Record<PlayerId, number | null>, decimals = 0, showMargin = false,
) {
  if (!decimals || messi === null || ronaldo === null || messi === ronaldo) return decimals;
  while (decimals < 4 && (
    formatStat(messi, decimals) === formatStat(ronaldo, decimals) ||
    (showMargin && formatStat(Math.abs(messi - ronaldo), decimals) === formatStat(0, decimals))
  )) decimals++;
  return decimals;
}

export function withComparisonPrecision(metric: Metric): Metric {
  if (!metric.decimals) return metric;
  const decimals = comparisonPrecision(metric.values, metric.decimals);
  return decimals === metric.decimals ? metric : { ...metric, decimals };
}

// The sheet leads with the same eight comparisons wherever the data permits.
// Use the unrounded totals, never the already normalized per-game or per-90 values.
export function sheetMetrics(metrics: Metric[]): Metric[] {
  const minutes = metrics.find(metric => metric.id === "minutes");
  if (!minutes) return metrics.map(withComparisonPrecision);
  const contributions = metrics.find(metric => metric.id === "contributions");
  const rows = metrics.map(metric =>
    metric.id === "goals-per-game" ? { ...metric, label: "Goals per game" } : metric
  );
  if (
    contributions && contributions.values.messi > 0 && contributions.values.ronaldo > 0 &&
    minutes.values.messi > 0 && minutes.values.ronaldo > 0
  ) {
    rows.push({
      id: "minutes-per-contribution",
      label: "Mins per goal/assist",
      values: {
        messi: minutes.values.messi / contributions.values.messi,
        ronaldo: minutes.values.ronaldo / contributions.values.ronaldo,
      },
      source: [...new Set([...minutes.source, ...contributions.source])],
      explanation: "Minutes played divided by the sum of goals and assists.",
      group: "overview",
      decimals: 1,
      derived: true,
      lowerIsBetter: true,
    });
  }
  const rank = (metric: Metric) => {
    const index = featuredSheetMetrics.indexOf(metric.id);
    return index === -1 ? featuredSheetMetrics.length : index;
  };
  return rows.sort((a, b) => rank(a) - rank(b)).map(withComparisonPrecision);
}

export const displayModes = { total: "Totals", "per-90": "Per 90", "per-game": "Per game" };

export function formatStat(value: number | null, decimals = 0) {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function leader(pair: Pair) {
  return pair.messi === pair.ronaldo ? null : pair.messi > pair.ronaldo ? "messi" : "ronaldo";
}
const gap = (pair: Pair) => Math.abs(pair.messi - pair.ronaldo);

export function comparisonInsight(scope: Scope, mode: GoalMode, baselineDate: string) {
  const goals = scope.goals;
  const winner = leader(goals);
  if (
    mode === "per-90" &&
    goals.messi > 0 &&
    goals.ronaldo > 0 &&
    scope.minutes.messi > 0 &&
    scope.minutes.ronaldo > 0
  ) {
    const intervals = {
      messi: Math.round(scope.minutes.messi / goals.messi),
      ronaldo: Math.round(scope.minutes.ronaldo / goals.ronaldo),
    };
    const [first, second] =
      intervals.messi <= intervals.ronaldo
        ? (["messi", "ronaldo"] as const)
        : (["ronaldo", "messi"] as const);
    if (intervals[first] === intervals[second])
      return `Both average a goal every ${intervals[first]} minutes, rounded to the nearest minute.`;
    return `${players[first].short} averages a goal every ${intervals[first]} minutes, compared with ${intervals[second]} for ${players[second].short}.`;
  }
  if (mode === "per-game" && scope.appearances.messi && scope.appearances.ronaldo) {
    return `Messi averages ${formatStat(
      goals.messi / scope.appearances.messi,
      2
    )} goals per appearance and Ronaldo averages ${formatStat(
      goals.ronaldo / scope.appearances.ronaldo,
      2
    )}.`;
  }
  const assists = scope.metrics.find((metric) => metric.id === "assists")?.values;
  const nonPenalty = scope.metrics.find((metric) => metric.id === "non-penalty-goals");
  const difference = gap(goals);
  const first = winner
    ? `${players[winner].short} leads by ${difference} ${difference === 1 ? "goal" : "goals"}.`
    : `Both have scored ${goals.messi} goals.`;
  if (nonPenalty && hasFullCoverage(nonPenalty, scope, baselineDate)) {
    const other = leader(nonPenalty.values);
    if (other && winner && other !== winner)
      return first + ` Excluding penalties, ${players[other].short} leads by ${gap(nonPenalty.values)}.`;
  }
  if (!assists) return first;
  const provider = leader(assists);
  if (!provider) return first + ` Both have ${assists.messi} assists.`;
  return (
    first +
    ` ${players[provider].short} has ${gap(assists)} more ${gap(assists) === 1 ? "assist" : "assists"}.`
  );
}
