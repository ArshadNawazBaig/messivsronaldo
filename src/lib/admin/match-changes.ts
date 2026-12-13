import { AdminError, type MatchRecord } from "./model";

// Both lists must describe the same selection (one match date or the full
// archive). Keep inserts distinct so an ID from a different date can't be
// overwritten by a provider response.
export function matchChanges(before: MatchRecord[], next: MatchRecord[]) {
  const previous = new Map(before.map(record => [record.id, record]));
  const insert: MatchRecord[] = [];
  const update: MatchRecord[] = [];
  const seen = new Set<string>();
  for (const record of next) {
    if (seen.has(record.id)) throw new AdminError("Duplicate match ID.", 409);
    seen.add(record.id);
    const old = previous.get(record.id);
    if (!old) insert.push(record);
    else if (old !== record && JSON.stringify(old) !== JSON.stringify(record)) update.push(record);
    previous.delete(record.id);
  }
  return { insert, update, remove: [...previous.keys()] };
}

export type MatchChanges = ReturnType<typeof matchChanges>;
