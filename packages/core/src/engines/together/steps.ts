import { restoreFields, type Together } from "../../restore-fields.ts";
import { sameValue } from "../../same-value.ts";
import type { RecordPatch, SharedRecords } from "./index.ts";

export interface RecordStepsOptions<T> {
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

const changedFields = <T extends { id: string }>(
  now: T,
  next: T,
  together: Together<T>,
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

export const createRecordSteps = <T extends { id: string }>(
  shared: SharedRecords<T>,
  { together = [], most = 100 }: RecordStepsOptions<T> = {},
): RecordSteps<T> => {
  const done: (readonly RecordPatch<T>[])[] = [];
  const undone: (readonly RecordPatch<T>[])[] = [];

  const reversed = (patches: readonly RecordPatch<T>[]) => {
    const records = new Map(shared.records().map((record) => [record.id, record]));
    return patches.toReversed().flatMap((patch): RecordPatch<T>[] => {
      const now = records.get(patch.id);
      if (patch.type === "removed")
        return now ? [] : [{ type: "added", id: patch.id, after: patch.before }];
      if (!now) return [];
      if (patch.type === "added")
        return changedFields(now, patch.after, together) === undefined
          ? [{ type: "removed", id: patch.id, before: now }]
          : [];
      const restored = changedFields(now, restoreFields(now, patch, together), together);
      return restored ? [restored] : [];
    });
  };

  const go = (from: typeof done, to: typeof done) => {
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
      done.push(patches);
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
