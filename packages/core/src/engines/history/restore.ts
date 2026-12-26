import { restoreFields } from "../../restore-fields.ts";
import { sameValue } from "../../same-value.ts";
import { isUnknownChange, labelOf, showsNothing, type HistoryFields } from "./change-text.ts";
import { oldestToNewest, type HistoryChange, type HistoryEntry } from "./entry.ts";

export type RestoreAnswer = void | { error: string } | Promise<void | { error: string }>;

export interface KeptField {
  field: string;
  label: string;
  why: "later" | "unknown";
}

export interface RestorePreview {
  back: readonly HistoryChange[];
  stays: readonly KeptField[];
}

type Values = Readonly<Record<string, unknown>>;

const notKnown = Symbol("not known");

const newestValues = (entries: readonly HistoryEntry[], fields: HistoryFields): Values =>
  Object.fromEntries(
    oldestToNewest(entries).flatMap(({ changes = [] }) =>
      changes.map(
        (change) =>
          [change.field, isUnknownChange(change, fields) ? notKnown : change.after] as const,
      ),
    ),
  );

const previewOf = (
  { changes = [] }: HistoryEntry,
  now: Values,
  fields: HistoryFields,
): RestorePreview => {
  const back: HistoryChange[] = [];
  const stays: KeptField[] = [];
  for (const [field, all] of Map.groupBy(changes, (change) => change.field)) {
    const change = { ...all.at(-1)!, before: all[0]!.before };
    if (all.some((one) => isUnknownChange(one, fields))) {
      stays.push({ field, label: labelOf(change, fields), why: "unknown" });
      continue;
    }
    if (showsNothing(change, fields)) continue;
    const restored = restoreFields<Values>(
      now,
      { before: { [field]: change.before }, after: { [field]: change.after } },
      [],
    );
    if (sameValue(restored[field], now[field]))
      stays.push({ field, label: labelOf(change, fields), why: "later" });
    else back.push({ ...change, before: change.after, after: change.before });
  }
  return { back, stays };
};

export const restorePreview = (
  entries: readonly HistoryEntry[],
  id: string,
  fields?: HistoryFields,
): RestorePreview => {
  const entry = entries.find((one) => one.id === id);
  return entry ? previewOf(entry, newestValues(entries, fields), fields) : { back: [], stays: [] };
};

export const restorableEntries = (
  entries: readonly HistoryEntry[],
  fields?: HistoryFields,
): ReadonlySet<string> => {
  const now = newestValues(entries, fields);
  return new Set(
    entries
      .filter(
        (entry) => entry.canRestore !== false && previewOf(entry, now, fields).back.length > 0,
      )
      .map(({ id }) => id),
  );
};

export type RestoreOutcome = { status: "done" } | { status: "failed"; error?: string };

export const settleRestore = async (run: () => RestoreAnswer): Promise<RestoreOutcome> => {
  try {
    const answer = await run();
    return answer ? { status: "failed", error: answer.error } : { status: "done" };
  } catch {
    return { status: "failed" };
  }
};
