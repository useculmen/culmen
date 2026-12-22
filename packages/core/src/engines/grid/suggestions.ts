import type { ChangeWrite, StagedChange, StagedChanges, WriteResult } from "../operate/index.ts";
import { isSame } from "./same.ts";
import type { CellEdit, RowSource } from "./source.ts";

export type GridSuggestions = ReadonlyMap<string, ReadonlyMap<string, StagedChange>>;

export const noSuggestions: GridSuggestions = new Map();

export const updateSuggestions = (
  suggestions: GridSuggestions,
  staged: StagedChanges,
  cells: readonly { target: string; key: string }[],
): GridSuggestions => {
  const next = new Map(suggestions);
  for (const [target, changed] of Map.groupBy(cells, (cell) => cell.target)) {
    const row = new Map(next.get(target));
    for (const { key } of changed) {
      const waiting = staged.waitingAt(target, key);
      if (waiting) row.set(key, waiting);
      else row.delete(key);
    }
    if (row.size > 0) next.set(target, row);
    else next.delete(target);
  }
  return next;
};

export const suggestionCount = (suggestions: GridSuggestions) =>
  [...suggestions.values()].reduce((count, row) => count + row.size, 0);

export const writeToRows =
  <T extends object>(source: RowSource<T>, getValue?: (row: T, key: string) => unknown) =>
  async (writes: readonly ChangeWrite[]): Promise<readonly WriteResult[]> => {
    const { commit } = source;
    if (!commit) throw new TypeError("This source has no commit().");
    const valueOf = getValue ?? ((row: T, key: string) => (row as Record<string, unknown>)[key]);
    const unversioned = [
      ...new Set(writes.flatMap(({ target, version }) => (version === undefined ? target : []))),
    ];
    if (unversioned.length > 0 && !source.get)
      throw new TypeError("Pass a version with each change, or give the source get().");
    const found =
      unversioned.length > 0 ? await source.get!(unversioned, new AbortController().signal) : [];
    const rows = new Map(found.map((row) => [row.id, row]));
    const checked = writes.map(
      ({
        target,
        key,
        value,
        expected,
        version,
      }): CellEdit | Exclude<WriteResult, { status: "saved" }> => {
        if (version !== undefined) return { rowId: target, key, value, version };
        const row = rows.get(target);
        if (!row) return { status: "rejected", message: "This row no longer exists." };
        const current = valueOf(row.data, key);
        return isSame(current, expected)
          ? { rowId: target, key, value, version: row.version }
          : { status: "conflict", current, version: row.version };
      },
    );
    const edits = checked.filter((entry) => "rowId" in entry);
    const results = edits.length > 0 ? await commit(edits) : [];
    if (results.length !== edits.length)
      throw new TypeError("commit() must return a result for each edit.");
    let at = 0;
    return checked.map((entry) => ("rowId" in entry ? results[at++]! : entry));
  };
