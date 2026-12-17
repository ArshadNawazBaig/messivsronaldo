import { reviewedDate } from "../data";
import { finishedRecords, participants, pitchFixtures, type PitchRequest } from "../pitch";
import { withReviewedMatches } from "../reviewed-matches";
import { commitRecords, readSnapshot } from "./database";
import { matchChanges } from "./match-changes";
import type { MatchRecord } from "./model";

// The daily job already holds the shared sync lock. Check only the last UTC
// day, after API-Football has had a chance to publish round-aware results.
export async function syncPitchDayUnderLock(date: string, request: PitchRequest) {
  if (date <= reviewedDate) return { added: 0, pending: 0 };
  const fixtures = await pitchFixtures(request, date);
  if (!fixtures.length) return { added: 0, pending: 0 };
  const snapshot = await readSnapshot();
  const existing = withReviewedMatches(snapshot).records;
  const insert: MatchRecord[] = [];
  let pending = 0;
  for (const match of fixtures) {
    const missing = participants(match).filter(({ player }) =>
      ![...existing, ...insert].some(r => r.player === player &&
        (r.id === `pitch:${match.id}:${player}` || Math.abs(Date.parse(r.date) - Date.parse(date)) <= 86_400_000)));
    if (!missing.length) continue;
    // PitchAPI does not distinguish MLS playoffs from regular league games.
    // Defer to the round-aware provider or a manual correction.
    if (match.status !== "finished" || missing.some(p => p.player === "messi" && !p.international)) {
      pending++;
      continue;
    }
    const verified = await finishedRecords(request, match);
    if (!verified.length) pending++;
    insert.push(...verified.filter(r => missing.some(p => p.player === r.player)));
  }
  if (insert.length) {
    await commitRecords(snapshot.revision, matchChanges([], insert), date, "sync",
      `PitchAPI verified ${insert.length} appearance(s) for ${date}.`);
  }
  return { added: insert.length, pending };
}
