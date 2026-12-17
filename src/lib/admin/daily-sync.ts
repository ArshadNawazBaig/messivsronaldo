import { snapshotDate } from "@/lib/data";
import { acquireSync, getConnection, history, logRun } from "./database";
import { readDailySyncState, saveDailySyncState, type DailySyncState } from "./daily-sync-state";
import { pitchClient, type PitchRequest } from "../pitch";
import { syncPitchDayUnderLock } from "./pitch-sync";
import { AdminError, type ProviderConnection } from "./model";
import { batchApiClient, FixtureDateRestriction, SuspendedAccountError, type ProviderFetch } from "./provider-client";
import { syncDateUnderLock } from "./service";

const maxDates = 7;
const timeBudgetMs = 240_000; // Leave time to persist progress before the 300-second function/lock limit.
function offsetDate(date: string, offset: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

export function dailySyncDates(today: string, state: DailySyncState) {
  const yesterday = offsetDate(today, -1);
  const dates = new Set([yesterday, offsetDate(today, -2), ...state.pendingDates.slice(0, 2)]
    .filter(date => date > snapshotDate && date <= yesterday));
  // Recent results always get checked, even if an older fixture needs manual review.
  for (let date = offsetDate(state.scannedThrough, 1); date <= yesterday && dates.size < maxDates; date = offsetDate(date, 1)) {
    dates.add(date);
  }
  return [...dates];
}

export async function runDailySync(options: { now?: Date; fetcher?: ProviderFetch; pitchFetcher?: PitchRequest } = {}) {
  const today = (options.now ?? new Date()).toISOString().slice(0, 10);
  const deadline = Date.now() + timeBudgetMs;
  const release = await acquireSync();
  try {
    const state = await readDailySyncState();
    // A verified replacement connection can recover a failed run once. The
    // next daily log entry consumes that opportunity under the same lock.
    if (state.lastRunDate && state.lastRunDate >= today) {
      const reconnected = state.lastRunDate === today && state.status === "failed"
        && (await history()).find(run => run.action === "daily" || (run.action === "connection" && run.status === "connected"))?.action === "connection";
      if (!reconnected) return { ...state, skipped: true };
    }
    // Reconnecting API-Football only retries that provider. Even a failed
    // PitchAPI request waits for the next UTC day.
    const key = process.env.PITCH_API_KEY?.trim();
    const pitch = state.lastRunDate === today ? undefined
      : options.pitchFetcher ?? (key && !options.fetcher ? pitchClient(key) : undefined);
    const dates = dailySyncDates(today, state);
    state.lastRunDate = today;
    state.status = "running";
    state.message = "Automatic daily update started.";
    await saveDailySyncState(state);
    await logRun(today, "daily", "running", state.message);
    try {
      const connection = await getConnection();
      if (connection) {
        const result = await checkApiFootball(dates, state, today, deadline, connection, options.fetcher);
        state.status = result.status;
        state.message = result.message;
      } else if (!pitch) {
        throw new AdminError("Connect API-Football in Settings to enable automatic updates.", 409);
      }
      if (pitch) {
        const date = offsetDate(today, -1);
        try {
          const { added, pending } = await syncPitchDayUnderLock(date, pitch);
          if (!connection) state.status = pending || state.pendingDates.length ? "partial" : "success";
          if (pending && state.status === "success") state.status = "partial";
          if (added && state.status === "failed") state.status = "partial";
          state.message = [
            connection && state.message,
            `PitchAPI checked ${date} and added ${added} appearance(s).`,
            pending && `${pending} fixture(s) need verification.`,
          ].filter(Boolean).join(" ");
        } catch {
          const message = "PitchAPI could not verify yesterday’s results. Review the provider and match details.";
          await logRun(date, "sync", "failed", message);
          if (!connection || state.status === "failed") state.status = "failed";
          else state.status = "partial";
          state.message = connection ? state.message + " " + message : message;
        }
      }
    } catch (error) {
      state.status = "failed";
      state.message = error instanceof AdminError ? error.message : "Automatic update could not finish. Review the provider connection and activity log.";
    }
    await saveDailySyncState(state);
    await logRun(today, "daily", state.status, state.message);
    return { ...state, skipped: false };
  } finally {
    await release();
  }
}

async function checkApiFootball(
  dates: string[], state: DailySyncState, today: string, deadline: number,
  connection: ProviderConnection, provider?: ProviderFetch,
): Promise<Pick<DailySyncState, "status" | "message">> {
  let completed = 0;
  let failed = 0;
  let accessRestricted = false;
  let availability: FixtureDateRestriction | undefined;
  let suspension: SuspendedAccountError | undefined;
  const attempted = new Set<string>();
  // One client shares quota counters across every date in the batch.
  const fetcher = provider ?? batchApiClient(connection.key, deadline);
  for (const date of dates) {
    if (Date.now() >= deadline) break;
    // Leave inaccessible days in the backlog without advancing the cursor.
    if (availability?.excludes(date)) continue;
    // Remember an in-flight date before fetching, so an interrupted run retries it tomorrow.
    state.pendingDates = [...state.pendingDates.filter(value => value !== date), date];
    await saveDailySyncState(state);
    let stop = false;
    try {
      const result = await syncDateUnderLock(date, undefined, connection, fetcher);
      if (!result.pending) state.pendingDates = state.pendingDates.filter(value => value !== date);
      completed++;
    } catch (error) {
      if (error instanceof SuspendedAccountError) {
        suspension = error;
        failed++;
      } else if (error instanceof AdminError && error.status === 403) {
        accessRestricted = true;
        if (error instanceof FixtureDateRestriction && error.excludes(date)) availability = error;
      } else failed++;
      // Live/disputed dates can wait while other valid dates publish. Provider outages and
      // quota exhaustion stop the batch instead of burning more requests.
      stop = !!suspension || !(error instanceof AdminError) || error.status === 429 || error.status >= 500;
    }
    attempted.add(date);
    while (attempted.has(offsetDate(state.scannedThrough, 1))) state.scannedThrough = offsetDate(state.scannedThrough, 1);
    await saveDailySyncState(state);
    if (stop) break;
  }
  const caughtUp = state.scannedThrough >= offsetDate(today, -1);
  const status = (failed || accessRestricted) && !completed ? "failed" : state.pendingDates.length || !caughtUp ? "partial" : "success";
  const guidance = suspension?.message ?? availability?.message ?? (accessRestricted
    ? "Some dates are blocked by your API-Football subscription. Add verified matches manually because retrying alone cannot resolve access restrictions."
    : status === "success" ? "All verified changes published." : "Remaining dates will be checked in the next daily run. See the activity log for details.");
  const message = [
    `${completed} UTC ${completed === 1 ? "date" : "dates"} checked.`,
    failed > 0 && `${failed} failed.`,
    state.pendingDates.length > 0 && `${state.pendingDates.length} awaiting retry.`,
    guidance,
  ].filter(Boolean).join(" ");
  return { status, message };
}
