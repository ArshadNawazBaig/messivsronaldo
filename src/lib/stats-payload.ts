import type { Metric, ScopeId, Stats } from "./football";
import type { PublishedData } from "./published-data";

// The shared layout needs every scope for the comparison controls. Index the
// repeated definitions and coverage notes once per publication. Keep numbers
// at their original precision, including nulls, zeroes and ratio inputs.
function table<T>() {
  const items: T[] = [];
  const index = new Map<string, number>();
  return {
    items,
    add(value: T) {
      const key = JSON.stringify(value);
      const existing = index.get(key);
      if (existing !== undefined) return existing;
      const position = items.push(value) - 1;
      index.set(key, position);
      return position;
    },
  };
}

type Coverage = Pick<Metric, "source" | "coverage" | "updatedThrough">;
type Definition = Omit<Metric, keyof Coverage | "values" | "ratioInputs">;
type MetricRow = [definition: number, coverage: number, messi: number, ronaldo: number, ratio?: Metric["ratioInputs"]];
type YearStats = [columns: number, ...values: number[]];

export function packStats({ scopes, calendarYears, ...common }: PublishedData) {
  const definitions = table<Definition>();
  const notes = table<Coverage>();
  const columns = table<(keyof Stats)[]>();

  function metricRow({ values, ratioInputs, source, coverage, updatedThrough, ...definition }: Metric): MetricRow {
    const note = notes.add({ source, ...(coverage && { coverage }), ...(updatedThrough && { updatedThrough }) });
    const row: MetricRow = [definitions.add(definition), note, values.messi, values.ronaldo];
    if (ratioInputs) row.push(ratioInputs);
    return row;
  }

  function yearStats(stats: Stats): YearStats {
    // An incomplete/new year can contain just goals, assists, appearances
    // and minutes. Its missing classifications must never become zeroes.
    const fields = Object.keys(stats) as (keyof Stats)[];
    const row: YearStats = [columns.add(fields)];
    for (const field of fields) {
      const pair = stats[field]!;
      row.push(pair.messi, pair.ronaldo);
    }
    return row;
  }

  return {
    common,
    scopes: Object.entries(scopes).map(([key, { metrics, ...scope }]) =>
      ({ key: key as ScopeId, ...scope, metrics: metrics.map(metricRow) })),
    years: calendarYears.map(({ year, career, club, international, league }) => ({
      year, career: yearStats(career), club: yearStats(club), international: yearStats(international), league: yearStats(league),
    })),
    definitions: definitions.items, notes: notes.items, columns: columns.items,
  };
}

export type StatsPayload = ReturnType<typeof packStats>;

export function unpackStats({ common, scopes, years, definitions, notes, columns }: StatsPayload): PublishedData {
  function stats(row: YearStats): Stats {
    return Object.fromEntries(columns[row[0]].map((field, i) =>
      [field, { messi: row[2 * i + 1], ronaldo: row[2 * i + 2] }])) as unknown as Stats;
  }
  function metric([definition, note, messi, ronaldo, ratioInputs]: MetricRow): Metric {
    return { ...definitions[definition], ...notes[note], values: { messi, ronaldo }, ...(ratioInputs && { ratioInputs }) };
  }
  // The footer needs only publication metadata. Decode each collection on
  // its first use and share it across all filters and cards in this layout.
  let decodedScopes: PublishedData["scopes"] | undefined;
  let decodedYears: PublishedData["calendarYears"] | undefined;
  return {
    ...common,
    get scopes() {
      return decodedScopes ??= Object.fromEntries(scopes.map(({ key, metrics, ...scope }) =>
        [key, { ...scope, metrics: metrics.map(metric) }])) as PublishedData["scopes"];
    },
    get calendarYears() {
      return decodedYears ??= years.map(({ year, career, club, international, league }) => ({
        year, career: stats(career), club: stats(club), international: stats(international), league: stats(league),
      }));
    },
  };
}
