import type Database from "better-sqlite3";
import { matchChanges } from "./match-changes";
import { dailySyncConfigured } from "../hosting";
import { snapshotDate } from "@/lib/data";
import { AdminError, checkDate, matchSchema, type AdminState, type MatchRecord, type ProviderConnection } from "./model";
import { acquireSync, commitRecords, getConnection, history, logRun, readMatchSelection, readSnapshot } from "./database";
import { fetchDate } from "./provider";
import { FixtureDateRestriction, type ProviderFetch } from "./provider-client";
import { dailySyncSchedule, readDailySyncState } from "./daily-sync-state";
export async function getAdminState(): Promise<AdminState> {
  const [connection, snapshot, runs, daily] = await Promise.all([getConnection(), readSnapshot(), history(), readDailySyncState()]);
  return {revision:snapshot.revision,records:snapshot.records,history:runs,providerConnected:!!connection,pitchConfigured:!!process.env.PITCH_API_KEY?.trim(),baseline:snapshotDate,today:new Date().toISOString().slice(0,10),connection:connection ? {messi:connection.messi,ronaldo:connection.ronaldo} : null, automaticUpdates:{scheduled:dailySyncConfigured(),schedule:dailySyncSchedule,...daily}};
}
export function mergeDate(existing: MatchRecord[], incoming: MatchRecord[], date: string, withdrawnIds: string[] = []) {
  const missing = existing.filter(r => r.date === date && !r.locked && r.provider === "api-football" && !incoming.some(n => n.id === r.id) && !withdrawnIds.includes(r.id));
  if (missing.length) throw new AdminError("A previously published match is missing from the provider response. Existing data was retained; review the provider or remove the record manually.", 422);
  // A missing fixture on the secondary feed cannot withdraw a PitchAPI result.
  // When both agree, the regular sync can fill in verified penalty attempts.
  const preserved = existing.filter(r => {
    if (r.date !== date || r.locked || r.provider === "manual") return true;
    if (r.provider !== "pitchapi") return false;
    const replacement = incoming.find(n => n.player === r.player && n.date === date);
    if (!replacement) return true;
    if (replacement.goals !== r.goals || replacement.assists !== r.assists || replacement.category !== r.category) {
      throw new AdminError("The providers disagree about a published match. Review it before replacing the record.", 422);
    }
    return false;
  });
  const protectedPlayers = new Set(preserved.filter(r => r.date === date).map(r => r.player));
  const fresh = incoming.filter(r => !protectedPlayers.has(r.player));
  if (new Set(fresh.map(r=>r.player)).size !== fresh.length) throw new AdminError("More than one match for a tracked player on this date requires manual review.");
  return [...preserved, ...fresh];
}
export async function syncDate(date: string, expected: number) {
  checkDate(date);
  const connection = await getConnection();
  if (!connection) throw new AdminError("Connect API-Football in Settings before fetching statistics.", 409);
  const release = await acquireSync();
  try { return (await syncDateUnderLock(date, expected, connection)).message; }
  finally { await release(); }
}
// Both the manual operation and the daily batch hold the shared sync lock.
export async function syncDateUnderLock(date: string, expected: number | undefined, connection: ProviderConnection, fetcher?: ProviderFetch) {
  try {
    const { revision, records: existing } = await readMatchSelection({ date });
    if (expected !== undefined && revision !== expected) throw new AdminError("Refresh the dashboard before syncing; another update was published.", 409);
    const result = await fetchDate(date,connection,fetcher);
    if (date <= snapshotDate) {
      const message = `Checked ${result.fixtures} tracked fixture(s); ${result.records.length} player record(s) available. This date is already in the reviewed baseline, so no totals were changed.`;
      await logRun(date,"check","checked",message); return {message, pending: result.pending > 0, changed: false};
    }
    const changes = matchChanges(existing, mergeDate(existing, result.records, date, result.withdrawnIds));
    const unchanged = !changes.insert.length && !changes.update.length && !changes.remove.length;
    const protectedCount = existing.filter(r => r.locked || r.provider === "manual").length;
    const details = !result.fixtures
      ? `No fixtures for either player's club or national team were returned for ${date} (UTC kickoff date). Try Update latest stats to check recent dates.`
      : `${result.records.length} player appearance(s) verified for ${date} (UTC); ${result.nonAppearances} unused substitute(s) excluded; ${result.skipped} unplayed/excluded fixture(s).`;
    const message = `${details} ${protectedCount ? `${protectedCount} manual correction(s) preserved. ` : ""}${result.pending ? `${result.pending} fixture(s) awaiting completion; check again later. ` : ""}${unchanged ? result.fixtures && !result.pending ? "Published records already match the verified data." : "Totals were not changed." : "Totals published across the website."}`;
    if (unchanged) await logRun(date,"check",result.pending ? "pending" : !result.fixtures ? "no-fixtures" : "unchanged",message);
    else await commitRecords(revision,changes,date,"sync",message);
    return {message, pending: result.pending > 0, changed: !unchanged};
  } catch (error) {
    await logRun(date,"sync",error instanceof FixtureDateRestriction ? "restricted" : "failed",error instanceof AdminError ? error.message : "The provider response could not be verified. No data was published.");
    throw error;
  }
}
export async function saveMatch(input: unknown, expected: number, db?: Database.Database, today?: string) {
  const record = matchSchema.parse(input); checkDate(record.date,today,true);
  record.locked = true; record.provider = "manual";
  record.team = ["league","club-cup"].includes(record.category) ? record.player === "messi" ? "Inter Miami" : "Al Nassr" : record.player === "messi" ? "Argentina" : "Portugal";
  const { records } = await readMatchSelection({ date: record.date, id: record.id }, db);
  if (records.some(r => r.date === record.date && r.player === record.player && r.id !== record.id)) throw new AdminError("A record for this player and date already exists. Edit that record to avoid counting the match twice.",409);
  await commitRecords(expected,matchChanges(records.filter(r => r.id === record.id), [record]),record.date,"manual",`Saved verified ${record.player} record: ${record.goals} goals, ${record.assists} assists. Manual edits are protected from sync.`,db);
}
export async function removeMatch(id: string, expected: number) {
  const { records: [record] } = await readMatchSelection({ id });
  if (!record) throw new AdminError("Match record not found.",404);
  await commitRecords(expected,matchChanges([record], []),record.date,"remove",`Removed ${record.player} vs ${record.opponent}. Totals recalculated.`);
}
