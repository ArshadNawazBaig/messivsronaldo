import ledger from "@/data/reviewed-matches.json";
import { matchSchema, type MatchRecord } from "./admin/model";
import { reviewedDate } from "./data";
import { matchScoring, scoringFields, type ScoringField } from "./match-scoring";

export const reviewedMatches = ledger.map(record => matchSchema.parse(record));
const reviewTime = `${reviewedDate}T00:00:00.000Z`;
const fields = Object.keys(scoringFields) as ScoringField[];

// The admin ledger can contain the same fixture under a different provider ID.
// Miami evening kickoffs may land on the following UTC day in the provider feed.
function sameMatch(a: MatchRecord, b: MatchRecord) {
  if (a.id === b.id) return true;
  if (a.player !== b.player) return false;
  if (a.date === b.date) return true;
  return a.team === "Inter Miami" && b.team === a.team &&
    a.opponent === b.opponent && Date.parse(b.date) - Date.parse(a.date) === 86_400_000;
}

function applyCorrection(reviewed: MatchRecord, stored: MatchRecord): MatchRecord {
  // Never fill scoring details from a conflicting result or classification.
  const scoring = matchScoring(reviewed);
  if (stored.goals !== reviewed.goals ||
    fields.some(field => stored[field] !== undefined && stored[field] !== scoring[field])) return stored;
  return { ...reviewed, ...stored };
}

type Snapshot = { records: MatchRecord[]; publishedAt: string | null; revision: number };

export function withReviewedMatches(snapshot: Snapshot): Snapshot {
  const records = [...reviewedMatches];
  for (const stored of snapshot.records) {
    const index = reviewedMatches.findIndex(reviewed => sameMatch(reviewed, stored));
    if (index === -1) records.push(stored);
    else records[index] = applyCorrection(reviewedMatches[index], stored);
  }
  const publishedAt = snapshot.publishedAt && snapshot.publishedAt > reviewTime
    ? snapshot.publishedAt : reviewTime;
  return { ...snapshot, records, publishedAt };
}
