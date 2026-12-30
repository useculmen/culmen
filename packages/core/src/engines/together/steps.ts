import { restoreFields, type Together } from "../../restore-fields.ts";
import { sameValue } from "../../same-value.ts";
import { redoChange } from "../../text-edits.ts";
import type { RecordPatch, SharedRecords } from "./index.ts";

export interface RecordStepsOptions<T> {
  textFields?: readonly (keyof T & string)[];
  groupWithin?: number;
  together?: Together<T>;
  most?: number;
}

export interface RecordSteps<T extends { id: string }> {
  change: (patches: readonly RecordPatch<T>[]) => void;
  undo: () => boolean;
  redo: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const changedFields = <T extends { id: string }>(
  now: T,
  next: T,
  together: Together<T> = [],
): RecordPatch<T> | undefined => {
  const names = [...new Set([...Object.keys(now), ...Object.keys(next)])] as (keyof T)[];
  const isChanged = (name: keyof T) => !sameValue(now[name], next[name]);
  const changed = names.filter(
    (name) => isChanged(name) || together.some((all) => all.includes(name) && all.some(isChanged)),
  );
  if (changed.length === 0) return undefined;
  const pick = (from: T) =>
    Object.fromEntries(
      changed.filter((name) => Object.hasOwn(from, name)).map((name) => [name, from[name]]),
    ) as Partial<T>;
  return { type: "changed", id: now.id, before: pick(now), after: pick(next) };
};

const joined = <T extends { id: string }>(
  step: readonly RecordPatch<T>[],
  patch: RecordPatch<T>,
): readonly RecordPatch<T>[] => {
  const last = step.at(-1);
  if (last?.type !== "changed" || patch.type !== "changed" || last.id !== patch.id)
    return [...step, patch];
  const namesIn = ({ before, after }: typeof patch) =>
    [...new Set([...Object.keys(before), ...Object.keys(after)])].toSorted();
  const isNext =
    sameValue(namesIn(last), namesIn(patch)) && sameValue({ ...last.after }, { ...patch.before });
  return isNext ? [...step.slice(0, -1), { ...patch, before: last.before }] : [...step, patch];
};

export const createRecordSteps = <T extends { id: string }>(
  shared: SharedRecords<T>,
  { textFields = [], together = [], groupWithin = 0, most = 100 }: RecordStepsOptions<T> = {},
): RecordSteps<T> => {
  const done: (readonly RecordPatch<T>[])[] = [];
  const undone: (readonly RecordPatch<T>[])[] = [];

  let changedAt = -Infinity;

  const restored = (now: T, patch: Extract<RecordPatch<T>, { type: "changed" }>): T => {
    const next = restoreFields(now, patch, together);
    for (const name of textFields) {
      const [before, after, live] = [patch.before[name], patch.after[name], now[name]];
      if (typeof before === "string" && typeof after === "string" && typeof live === "string")
        next[name] = redoChange(after, before, live) as T[typeof name];
    }
    return next;
  };

  const reversed = (patches: readonly RecordPatch<T>[]) => {
    const records = new Map(shared.records().map((record) => [record.id, record]));
    const back = (patch: RecordPatch<T>): RecordPatch<T> | undefined => {
      const now = records.get(patch.id);
      if (patch.type === "removed")
        return now ? undefined : { type: "added", id: patch.id, after: patch.before };
      if (!now) return undefined;
      if (patch.type === "changed") return changedFields(now, restored(now, patch), together);
      return changedFields(now, patch.after) === undefined
        ? { type: "removed", id: patch.id, before: now }
        : undefined;
    };
    return patches.toReversed().flatMap((patch) => {
      const next = back(patch);
      if (!next) return [];
      if (next.type === "removed") records.delete(next.id);
      else if (next.type === "added") records.set(next.id, next.after);
      else {
        const now = { ...records.get(next.id)!, ...next.after };
        for (const name of Object.keys(next.before) as (keyof T)[])
          if (!Object.hasOwn(next.after, name)) delete now[name];
        records.set(next.id, now);
      }
      return [next];
    });
  };

  const go = (from: typeof done, to: typeof done) => {
    changedAt = -Infinity;
    for (let step = from.pop(); step; step = from.pop()) {
      const patches = reversed(step);
      if (patches.length === 0) continue;
      to.push(patches);
      shared.change(patches);
      return true;
    }
    return false;
  };

  return {
    change: (patches) => {
      if (patches.length === 0) return;
      const now = performance.now();
      if (now - changedAt < groupWithin && done.length > 0)
        done.push(patches.reduce(joined<T>, done.pop()!));
      else done.push(patches);
      changedAt = now;
      if (done.length > most) done.shift();
      undone.length = 0;
      shared.change(patches);
    },
    undo: () => go(done, undone),
    redo: () => go(undone, done),
    canUndo: () => done.some((step) => reversed(step).length > 0),
    canRedo: () => undone.some((step) => reversed(step).length > 0),
  };
};
