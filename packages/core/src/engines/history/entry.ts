import type { Actor } from "../runs/events.ts";
import { sameValue } from "../../same-value.ts";
import { readTime } from "../time/calendar.ts";

export interface HistoryActor extends Actor {
  src?: string;
}

export interface HistoryChange {
  field: string;
  label?: string;
  before?: unknown;
  after?: unknown;
  isSecret?: boolean;
}

export interface HistoryEntry {
  id: string;
  time: string;
  by?: HistoryActor;
  summary?: string;
  changes?: readonly HistoryChange[];
  canRestore?: boolean;
  restoredFrom?: string;
}

const timesOf = (entries: readonly HistoryEntry[]) => entries.map(({ time }) => readTime(time));

const brokenLinks = (entries: readonly HistoryEntry[]) => {
  const last = new Map<string, unknown>();
  let count = 0;
  for (const { changes = [] } of entries)
    for (const { field, before, after } of changes) {
      if (before === undefined && after === undefined) {
        last.delete(field);
        continue;
      }
      if (last.has(field) && !sameValue(last.get(field) ?? "", before ?? "")) count += 1;
      last.set(field, after);
    }
  return count;
};

export const isOldestFirst = (entries: readonly HistoryEntry[]): boolean => {
  const times = timesOf(entries).filter((time) => time !== undefined);
  const first = times[0];
  const last = times.at(-1);
  if (first !== undefined && last !== undefined && first !== last) return first < last;
  return brokenLinks(entries) < brokenLinks(entries.toReversed());
};

export const oldestToNewest = (entries: readonly HistoryEntry[]): readonly HistoryEntry[] => {
  const inOrder = isOldestFirst(entries) ? entries : entries.toReversed();
  const times = timesOf(inOrder);
  if (times.includes(undefined)) return inOrder;
  return inOrder
    .map((entry, index) => ({ entry, time: times[index]! }))
    .toSorted((a, b) => a.time - b.time)
    .map(({ entry }) => entry);
};
