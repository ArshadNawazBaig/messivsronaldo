import { calendarYears as baselineYears, clubs as baselineClubs, scopes as baselineScopes, snapshotDate as baselineDate, snapshotLabel as baselineLabel, reviewedDate as baselineReviewed, datasetVersion as baselineVersion, makeScope, type Stats, type ScopeId, type Scope } from "./data";
import type { MatchRecord } from "./admin/model";
import { matchScoring, scoringFields, type ScoringField } from "./match-scoring";
const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = (date: string) => dates.format(new Date(`${date}T00:00:00Z`));
export type CalendarYear = { year: number; career: Stats; club: Stats; international: Stats; league: Stats };
type ScoredMatch = { record: MatchRecord; scoring: ReturnType<typeof matchScoring> };
const classifications = [...Object.keys(scoringFields), "hatTricks"] as (ScoringField | "hatTricks")[];
const fields = ["goals", "assists", "appearances", "minutes"] as const;
const blank = (): Stats => ({goals:{messi:0,ronaldo:0},assists:{messi:0,ronaldo:0},appearances:{messi:0,ronaldo:0},minutes:{messi:0,ronaldo:0}});
// Strip verification URLs before crossing the server/client boundary.
function publicStats<T extends { source?: string }>(record: T): Omit<T, "source"> {
  const copy = { ...record };
  delete copy.source;
  return copy;
}

export function buildPublishedData(records: MatchRecord[] = [], revision = 0, publishedAt: string | null = null) {
  const scopes = structuredClone(baselineScopes);
  const calendarYears: CalendarYear[] = structuredClone(baselineYears.map(publicStats));
  const clubs = baselineClubs.map(publicStats);
  const stats = Object.fromEntries(Object.entries(scopes).map(([id, scope]) => {
    const core = blank();
    for (const field of fields) core[field] = {...scope.metrics.find(m => m.id === field)!.values};
    return [id, core];
  })) as Record<ScopeId, Stats>;
  const scopeRecords = new Map<ScopeId, ScoredMatch[]>();
  const unique = new Set<string>();
  let latest = baselineDate;
  function add(target: Stats, { record, scoring }: ScoredMatch) {
    for (const field of fields) target[field][record.player] += record[field];
    for (const field of classifications) {
      if (target[field] && scoring[field] !== undefined) target[field]![record.player] += scoring[field]!;
    }
  }
  for (const record of records) {
    if (record.date <= baselineDate || unique.has(record.id)) continue;
    unique.add(record.id); if (record.date > latest) latest = record.date;
    // A single fixture can affect several scopes and calendar views.
    const match = { record, scoring: matchScoring(record) };
    const international = ["international","world-cup","copa-euros"].includes(record.category);
    const ids: ScopeId[] = ["career", international ? "international" : "club", international ? "career-europe" : "current-clubs"];
    if (record.category === "league") ids.push("league");
    if (record.category === "world-cup" || record.category === "copa-euros") ids.push(record.category);
    if (record.headToHead) ids.push("head-to-head");
    if (record.date.startsWith("2026-")) ids.push("2026");
    for (const id of ids) {
      add(stats[id], match);
      const matches = scopeRecords.get(id);
      if (matches) matches.push(match);
      else scopeRecords.set(id, [match]);
    }
    const yearNumber = Number(record.date.slice(0,4));
    let year = calendarYears.find(y => y.year === yearNumber);
    if (!year) { year = {year:yearNumber,career:blank(),club:blank(),international:blank(),league:blank()}; calendarYears.push(year); }
    add(year.career, match);
    add(international ? year.international : year.club, match);
    if (record.category === "league") add(year.league, match);
    if (!international) {
      const club = clubs.find(c => c.id === (record.player === "messi" ? "messi-miami" : "ronaldo-nassr"))!;
      for (const field of fields) club[field] += record[field];
      club.hatTricks += record.goals >= 3 ? 1 : 0;
    }
  }
  function latestDate(matches: ScoredMatch[]) {
    return matches.reduce((last, { record }) => record.date > last ? record.date : last, baselineDate);
  }
  for (const [id, matches] of scopeRecords) {
    const date = latestDate(matches);
    const old = scopes[id];
    const period = `Updated ${dateLabel(date)}`;
    const description = id === "head-to-head"
      ? "Recorded meetings in which both players appeared: competitive club games and senior international friendlies. Exhibitions are excluded. See the update log for post-baseline records."
      : id === "2026"
        ? `${old.description} See the update log for coverage.`
        : `${old.description} The update log lists recent matches and scoring details. Scoring breakdowns have individual coverage notes.`;
    const updated: Scope = makeScope(id,old.label,old.shortLabel,stats[id],[...old.source,"updates"],description,period);
    updated.updatedThrough = date;
    updated.metrics.push(...old.metrics.filter(m => m.group === "scoring").map(m => {
      const metricId = m.id as keyof ReturnType<typeof matchScoring>;
      const conversion = m.id === "penalty-conversion";
      const verified = matches.filter(({scoring}) => conversion
        ? scoring.penalties !== undefined && scoring.penaltyAttempts !== undefined
        : scoring[metricId] !== undefined);
      if (!verified.length) return {...m,coverage:`Through ${baselineLabel}`,explanation:`${m.explanation} Newer match records still need this classification; this figure retains its reviewed cutoff.`};
      const values = {...m.values};
      let ratioInputs = m.ratioInputs;
      if (conversion) {
        // Both parts of the ratio must cover the same matches.
        const penalties = {...old.metrics.find(metric => metric.id === "penalties")!.values};
        const attempts = {...old.metrics.find(metric => metric.id === "penaltyAttempts")!.values};
        for (const {record,scoring} of verified) {
          penalties[record.player] += scoring.penalties!;
          attempts[record.player] += scoring.penaltyAttempts!;
        }
        for (const player of ["messi","ronaldo"] as const) values[player] = penalties[player] / attempts[player] * 100;
        ratioInputs = { numerator: penalties, denominator: attempts };
      } else {
        for (const {record,scoring} of verified) values[record.player] += scoring[metricId]!;
      }
      const updatedThrough = latestDate(verified);
      const unclassified = matches.length - verified.length;
      return {...m,values,...(ratioInputs && {ratioInputs}),source:[...m.source,"updates" as const],updatedThrough,
        coverage:unclassified ? `Verified records to ${dateLabel(updatedThrough)} · partial coverage` : `Updated ${dateLabel(updatedThrough)}`,
        explanation:`${m.explanation} Reviewed baseline plus verified match details in the public update log.${unclassified ? ` ${unclassified} match record(s) still need this classification and are not included in this breakdown.` : " All published match records in this scope are included."}`};
    }));
    updated.answer = `${updated.answer} Check each scoring breakdown's individual coverage notes.`;
    scopes[id] = updated;
  }
  // Publication freshness is independent of the dates of the matches covered.
  const lastUpdatedAt = publishedAt ?? `${latest}T00:00:00.000Z`;
  return {scopes,calendarYears:calendarYears.sort((a,b)=>a.year-b.year),clubs,snapshotDate:latest,snapshotLabel:dateLabel(latest),lastUpdatedAt,lastUpdatedLabel:dateLabel(lastUpdatedAt.slice(0,10)),reviewedDate:baselineReviewed,datasetVersion:revision ? `${baselineVersion}+r${revision}` : baselineVersion,coverageNote:records.length ? "We add verified matches to the reviewed totals. The update log lists those additions, and unlisted dates have not been verified. We flag incomplete scoring breakdowns. Assist definitions may differ between providers." : "",baselineDate};
}
export type PublishedData = ReturnType<typeof buildPublishedData>;
