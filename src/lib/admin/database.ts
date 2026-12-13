import postgres, { type Sql } from "postgres";
import { randomBytes } from "node:crypto";
import { matchChanges, type MatchChanges } from "./match-changes";
import { requiresPostgres } from "../hosting";
import type Database from "better-sqlite3";
import * as local from "./store";
import { AdminError, type MatchRecord, type RunRecord, type ProviderConnection } from "./model";

let sql: Sql | undefined;
export async function postgresStore() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (requiresPostgres()) throw new AdminError("The production database is not configured.", 503);
    return null;
  }
  sql ??= postgres(url, { max: 3, idle_timeout: 20, connect_timeout: 10, prepare: false, onnotice: () => {} });
  return sql;
}

async function remote(db?: Database.Database) { return db ? null : postgresStore(); }
export async function readSnapshot(db?: Database.Database): Promise<{ revision: number; records: MatchRecord[]; publishedAt: string | null }> {
  const pg = await remote(db);
  if (!pg) {
    const sqlite = db ?? local.store();
    return sqlite.transaction(() => ({ revision: local.revision(sqlite), records: local.readRecords(sqlite), publishedAt: local.lastPublishedAt(sqlite) }))();
  }
  // Read the publication timestamp with its revision and records, including
  // existing publications. Checks and failed syncs must not advance this date.
  const [row] = await pg`SELECT revision,
    (SELECT COALESCE(json_agg(data::json ORDER BY id), '[]'::json) FROM matches) AS records,
    (SELECT at FROM runs WHERE status='success' AND action IN ('sync','manual','remove','undo') ORDER BY id DESC LIMIT 1) AS published_at
    FROM state WHERE id=1`;
  return { revision: row.revision, records: row.records, publishedAt: row.published_at };
}
export async function readRecords(db?: Database.Database) { return (await readSnapshot(db)).records; }
// Read the relevant rows and revision together. Manual edits also need the
// original ID in case a correction moves a match to a different date.
export async function readMatchSelection({ date, id }: { date?: string; id?: string }, db?: Database.Database): Promise<{ revision: number; records: MatchRecord[] }> {
  const pg = await remote(db);
  if (!pg) {
    const sqlite = db ?? local.store();
    return sqlite.transaction(() => {
      const rows = sqlite.prepare("SELECT data FROM matches WHERE id=? OR json_extract(data,'$.date')=? ORDER BY id")
        .all(id ?? null, date ?? null) as { data: string }[];
      return { revision: local.revision(sqlite), records: rows.map(row => JSON.parse(row.data)) };
    })();
  }
  const where = date ? pg`id = ${id ?? null} OR data::json->>'date' = ${date}` : pg`id = ${id ?? null}`;
  const [row] = await pg`SELECT revision,
    (SELECT COALESCE(json_agg(data::json ORDER BY id), '[]'::json)
      FROM matches WHERE ${where}) AS records FROM state WHERE id=1`;
  return { revision: row.revision, records: row.records };
}
export async function revision(): Promise<number> {
  const pg = await remote();
  if (!pg) return local.revision();
  const [row] = await pg`SELECT revision FROM state WHERE id=1`;
  return row.revision;
}
export async function history(): Promise<RunRecord[]> {
  const pg = await remote();
  return pg ? await pg`SELECT id,at,date,action,status,message FROM runs ORDER BY id DESC LIMIT 100` as unknown as RunRecord[] : local.history();
}
export async function fullHistory() {
  const pg = await remote();
  return pg ? [...await pg`SELECT id,at,date,action,status,message,before_data FROM runs ORDER BY id`] : local.store().prepare("SELECT id,at,date,action,status,message,before_data FROM runs ORDER BY id").all();
}
export async function logRun(date: string, action: string, status: string, message: string, before: MatchRecord[] = []) {
  const pg = await remote();
  if (!pg) return local.logRun(date, action, status, message, before);
  await pg`INSERT INTO runs (at,date,action,status,message,before_data) VALUES (${new Date().toISOString()},${date},${action},${status},${message},${JSON.stringify(before)})`;
}
export async function commitRecords(expected: number, next: MatchRecord[] | MatchChanges, date: string, action: string, message: string, db?: Database.Database) {
  const pg = await remote(db);
  if (!pg) return local.commitRecords(expected, next, date, action, message, db);
  await pg.begin(async tx => {
    const [state] = await tx`SELECT revision FROM state WHERE id=1 FOR UPDATE`;
    if (state.revision !== expected) throw new AdminError("Data changed while you were working. Refresh the dashboard and try again.", 409);
    const changes = Array.isArray(next)
      ? matchChanges((await tx`SELECT data FROM matches`).map(row => JSON.parse(row.data)), next)
      : next;
    // Keep the full undo snapshot inside Postgres. A failed write also rolls
    // back this log entry and the revision increment.
    await tx`INSERT INTO runs (at,date,action,status,message,before_data)
      SELECT ${new Date().toISOString()}, ${date}, ${action}, 'success', ${message},
        COALESCE(json_agg(data::json ORDER BY id)::text, '[]') FROM matches`;
    if (changes.remove.length) await tx`DELETE FROM matches WHERE id IN ${tx(changes.remove)}`;
    if (changes.update.length) {
      const rows = changes.update.map(record => [record.id, JSON.stringify(record)]);
      await tx`UPDATE matches SET data=changed.data FROM (VALUES ${tx(rows)}) AS changed(id,data)
        WHERE matches.id=changed.id`;
    }
    if (changes.insert.length) {
      const rows = changes.insert.map(record => ({ id: record.id, data: JSON.stringify(record) }));
      await tx`INSERT INTO matches ${tx(rows, "id", "data")}`;
    }
    await tx`UPDATE state SET revision=revision+1 WHERE id=1`;
  });
}
export async function undoLast(expected: number) {
  const pg = await remote();
  if (!pg) return local.undoLast(expected);
  // commitRecords checks the caller's revision under a write lock before publishing.
  const [last] = await pg`SELECT id,date,before_data FROM runs WHERE status='success' AND action IN ('sync','manual','remove','undo') ORDER BY id DESC LIMIT 1`;
  if (!last) throw new AdminError("There is no published change to undo.");
  await commitRecords(expected, JSON.parse(last.before_data), last.date, "undo", `Restored data from before update #${last.id}.`);
}
export async function saveConnection(connection: ProviderConnection) {
  const pg = await remote();
  if (!pg) return local.saveConnection(connection);
  const payload = local.encryptConnection(connection);
  await pg`INSERT INTO settings (key,value) VALUES ('provider',${payload}) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`;
}
export async function getConnection() {
  const pg = await remote();
  if (!pg) return local.getConnection();
  const [row] = await pg`SELECT value FROM settings WHERE key='provider'`;
  return row ? local.decryptConnection(row.value) : null;
}
export async function readSetting(key: string) {
  const pg = await remote();
  const row = pg ? (await pg`SELECT value FROM settings WHERE key=${key}`)[0]
    : local.store().prepare("SELECT value FROM settings WHERE key=?").get(key) as { value: string } | undefined;
  return row?.value as string | undefined;
}
export async function writeSetting(key: string, value: string) {
  const pg = await remote();
  if (!pg) { local.store().prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, value); return; }
  await pg`INSERT INTO settings (key,value) VALUES (${key},${value}) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`;
}
export async function acquireSync() {
  const pg = await remote();
  if (!pg) return local.acquireSync();
  const token = randomBytes(16).toString("hex");
  const now = Date.now();
  const rows = await pg`INSERT INTO locks (id,token,expires) VALUES (1,${token},${now + 300_000}) ON CONFLICT (id) DO UPDATE SET token=EXCLUDED.token,expires=EXCLUDED.expires WHERE locks.expires < ${now} RETURNING id`;
  if (!rows.length) throw new AdminError("An update is already running. Wait for it to finish.", 409);
  return async () => { await pg`DELETE FROM locks WHERE token=${token}`; };
}
export async function sessionValid(token: string) {
  const pg = await remote();
  const session = pg ? (await pg`SELECT expires FROM sessions WHERE token=${token}`)[0] : local.store().prepare("SELECT expires FROM sessions WHERE token=?").get(token) as { expires: number } | undefined;
  return !!session && Number(session.expires) > Date.now();
}
export async function recordLoginAttempt(now: number) {
  const pg = await remote();
  if (!pg) {
    const db = local.store();
    return db.transaction(() => {
      db.prepare("DELETE FROM login_attempts WHERE at < ?").run(now - 900_000);
      const count = (db.prepare("SELECT COUNT(*) AS n FROM login_attempts").get() as { n: number }).n;
      if (count >= 10) throw new AdminError("Too many sign-in attempts. Try again in 15 minutes.", 429);
      db.prepare("INSERT INTO login_attempts (at) VALUES (?)").run(now);
    }).immediate();
  }
  await pg.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(17071701)`;
    await tx`DELETE FROM login_attempts WHERE at < ${now - 900_000}`;
    const [row] = await tx`SELECT COUNT(*)::integer AS n FROM login_attempts`;
    if (row.n >= 10) throw new AdminError("Too many sign-in attempts. Try again in 15 minutes.", 429);
    await tx`INSERT INTO login_attempts (at) VALUES (${now})`;
  });
}
export async function saveSession(token: string, expires: number) {
  const pg = await remote();
  if (!pg) {
    const db = local.store();
    db.prepare("DELETE FROM login_attempts").run();
    db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
    db.prepare("INSERT INTO sessions (token,expires) VALUES (?,?)").run(token, expires);
    return;
  }
  await pg.begin(async tx => {
    await tx`DELETE FROM login_attempts`;
    await tx`DELETE FROM sessions WHERE expires <= ${Date.now()}`;
    await tx`INSERT INTO sessions (token,expires) VALUES (${token},${expires})`;
  });
}
export async function deleteSession(token: string) {
  const pg = await remote();
  if (!pg) { local.store().prepare("DELETE FROM sessions WHERE token=?").run(token); return; }
  await pg`DELETE FROM sessions WHERE token=${token}`;
}
export async function closeDatabase() { if (sql) await sql.end(); sql = undefined; }
