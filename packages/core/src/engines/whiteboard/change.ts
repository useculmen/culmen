import { sameValue } from "../../same-value.ts";
import type { RecordPatch } from "../together/index.ts";
import type { WhiteboardContent, WhiteboardObject } from "./contract.ts";

export type WhiteboardPatch<O extends WhiteboardObject = WhiteboardObject> = RecordPatch<O>;

export interface WhiteboardChange<O extends WhiteboardObject = WhiteboardObject> {
  objects: readonly WhiteboardPatch<O>[];
}

export const fieldsTogether: readonly (readonly string[])[] = [
  ["x", "y"],
  ["width", "height"],
];

export const objectsById = <O extends WhiteboardObject>({ objects }: WhiteboardContent<O>) =>
  new Map(objects.map((object) => [object.id, object]));

const pick = <O extends object>(object: O, names: ReadonlySet<string>) =>
  Object.fromEntries(
    Object.entries(object).filter(([name, value]) => names.has(name) && value !== undefined),
  ) as Partial<O>;

const compareObjects = <O extends WhiteboardObject>(
  before: O,
  after: O,
): WhiteboardPatch<O> | undefined => {
  const names = (Object.keys({ ...before, ...after }) as (keyof O & string)[])
    .filter((name) => !sameValue(before[name], after[name]))
    .flatMap(
      (name): readonly string[] => fieldsTogether.find((fields) => fields.includes(name)) ?? [name],
    );
  if (names.length === 0) return undefined;
  const changed = new Set(names);
  return {
    type: "changed",
    id: before.id,
    before: pick(before, changed),
    after: pick(after, changed),
  };
};

export const compareWhiteboards = <O extends WhiteboardObject>(
  before: WhiteboardContent<O>,
  after: WhiteboardContent<O>,
): WhiteboardChange<O> => {
  const hasSameIds =
    before.objects.length === after.objects.length &&
    before.objects.every(({ id }, index) => id === after.objects[index]!.id);
  if (hasSameIds)
    return {
      objects: before.objects.flatMap((object, index) => {
        const next = after.objects[index]!;
        return next === object ? [] : (compareObjects(object, next) ?? []);
      }),
    };
  const earlier = objectsById(before);
  const later = objectsById(after);
  return {
    objects: [
      ...before.objects.flatMap((object): WhiteboardPatch<O>[] => {
        const { id } = object;
        const next = later.get(id);
        if (!next) return [{ type: "removed", id, before: object }];
        const patch = next === object ? undefined : compareObjects(object, next);
        return patch ? [patch] : [];
      }),
      ...after.objects.flatMap((object): WhiteboardPatch<O>[] =>
        earlier.has(object.id) ? [] : [{ type: "added", id: object.id, after: object }],
      ),
    ],
  };
};

const patchObject = <O extends WhiteboardObject>(
  object: O,
  { before, after }: { before: Partial<O>; after: Partial<O> },
): O => {
  const next = { ...object, ...after };
  for (const name of Object.keys(before) as (keyof O)[])
    if (!Object.hasOwn(after, name)) delete next[name];
  return next;
};

export const applyWhiteboardChange = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  change: WhiteboardChange<O>,
): WhiteboardContent<O> => {
  const objects = objectsById(board);
  for (const patch of change.objects) {
    const object = objects.get(patch.id);
    if (patch.type === "added") objects.set(patch.id, patch.after);
    else if (patch.type === "removed") objects.delete(patch.id);
    else if (object) objects.set(patch.id, patchObject(object, patch));
  }
  return { ...board, objects: [...objects.values()] };
};

const indexes = new WeakMap<object, ReadonlyMap<string, WhiteboardObject>>();

const indexOf = <O extends WhiteboardObject>(board: WhiteboardContent<O>) => {
  const index = indexes.get(board) ?? objectsById(board);
  indexes.set(board, index);
  return index as ReadonlyMap<string, O>;
};

export const changedPart = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  change: WhiteboardChange<O>,
): unknown =>
  change.objects.map((patch) => {
    const object = indexOf(board).get(patch.id);
    if (patch.type !== "changed") return object !== undefined;
    return Object.keys({ ...patch.before, ...patch.after }).map(
      (name) => object?.[name as keyof O],
    );
  });
